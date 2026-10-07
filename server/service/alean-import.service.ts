import { randomUUID } from 'node:crypto';

import type { Prisma } from '~~/prisma/generated/client';

import { aleanFiltersComposer } from '#server/service/alean-filters-composer.service';
import {
  AleanRestService,
  type AleanHotelDescription,
  type AleanHotelListItem,
} from '#server/service/alean-rest.service';
import { getAuthorizedAleanService } from '#server/service/alean-session.service';
import { prisma } from '#server/service/prisma.service';
import { CacheUtils } from '#server/utils/cache.utils';
import type {
  AleanImportEvent,
  AleanImportLogItem,
  AleanImportLogLevel,
  AleanImportResultItem,
  AleanImportSnapshot,
  AleanImportSummary,
} from '#shared/types/admin/alean-import';

type Listener = (event: AleanImportEvent) => void;
type CityLookupItem = { id: number; slug: string; name: string };
type ListingTypeLookupItem = { id: number; value: string; name: string };
type ExistingAleanListingItem = {
  id: number;
  CID: string | null;
  title: string;
  city: {
    name: string;
  };
  aleanListingData: {
    CatalogID: number;
    CID: string;
    HotelName: string;
    TownName: string;
  } | null;
};

function getCitySlugByAleanResortId(resortId: number): string | undefined {
  const citiesSlugsCompareWithAleanResortIDs: Record<string, number[]> = {
    gagra: [102, 1134, 1704],
    picunda: [1482, 106, 109, 1710, 1343],
    candripsh: [1707],
    gudauta: [116, 1053, 1170, 1224],
    'novyy-afon': [123],
    ochamchyra: [603],
    suhum: [1040, 111, 1337, 1640],
  };

  return Object.entries(citiesSlugsCompareWithAleanResortIDs).find(([, resortIds]) =>
    resortIds.includes(resortId),
  )?.[0];
}

function getListingTypeSlug(hotelTypeName: string): string {
  const typesSlugsCompareWithHotelTypeName: Record<string, string[]> = {
    'guest-house': ['гостевой дом'],
    cottages: ['коттедж/вилла'],
    hotels: [
      'отель/гостиница',
      'санаторий',
      'эко-отель',
      'бутик-отель',
      'мини-отель',
      'пансионат',
      'оздоровительный комплекс',
      'апарт-отель',
      'апартаменты/квартиры',
    ],
  };

  const normalized = hotelTypeName.trim().toLowerCase();

  return (
    Object.entries(typesSlugsCompareWithHotelTypeName).find(([, names]) =>
      names.includes(normalized),
    )?.[0] ?? 'hotels'
  );
}

function parseLevel(input: string | null | undefined): number | null {
  if (!input || typeof input !== 'string') {
    return null;
  }

  const match = input
    .trim()
    .toLowerCase()
    .match(/^(\d+)/);

  if (!match?.[1]) {
    return null;
  }

  const level = Number.parseInt(match[1], 10);
  return Number.isNaN(level) ? null : level;
}

function parseNumberOrZero(input: string | number | null | undefined) {
  const value = typeof input === 'number' ? input : Number.parseFloat(input ?? '');
  return Number.isFinite(value) ? value : 0;
}

function parseNumberOrNull(input: string | number | null | undefined) {
  const value = typeof input === 'number' ? input : Number.parseInt(input ?? '', 10);
  return Number.isFinite(value) ? value : null;
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

function buildResultItem({
  catalogId,
  cid,
  title,
  cityName,
}: {
  catalogId: number | null;
  cid: string;
  title: string;
  cityName: string;
}): AleanImportResultItem {
  return {
    id: `${catalogId ?? 'unknown'}:${cid}`,
    catalogId,
    cid,
    title,
    cityName,
    href: `/hotel/${cid}`,
  };
}

function cloneSnapshot(snapshot: AleanImportSnapshot): AleanImportSnapshot {
  return {
    ...snapshot,
    logs: snapshot.isRunning ? [...snapshot.logs] : [],
    missingListings: [...snapshot.missingListings],
    createdListings: [...snapshot.createdListings],
  };
}

class AleanImportService {
  private readonly restService = new AleanRestService();
  private readonly listeners = new Set<Listener>();
  private state: AleanImportSnapshot = this.createEmptySnapshot();

  subscribe(listener: Listener) {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot() {
    return cloneSnapshot(this.state);
  }

  getSummary(): AleanImportSummary {
    const {
      logs: _logs,
      missingListings: _missingListings,
      createdListings: _createdListings,
      ...summary
    } = this.state;
    return { ...summary };
  }

  isRunning() {
    return this.state.isRunning;
  }

  start() {
    if (this.state.isRunning) {
      return false;
    }

    this.state = {
      ...this.createEmptySnapshot(),
      runId: randomUUID(),
      isRunning: true,
      startedAt: new Date().toISOString(),
    };

    this.broadcastSnapshot();

    void this.run();

    return true;
  }

  private createEmptySnapshot(): AleanImportSnapshot {
    return {
      runId: null,
      isRunning: false,
      phase: 'idle',
      startedAt: null,
      finishedAt: null,
      total: 0,
      processed: 0,
      totalExisting: 0,
      updatedExisting: 0,
      missingInAlean: 0,
      totalNew: 0,
      created: 0,
      skipped: 0,
      failed: 0,
      error: null,
      logs: [],
      missingListings: [],
      createdListings: [],
    };
  }

  private broadcast(event: AleanImportEvent) {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (error) {
        console.error('Ошибка отправки события импорта Alean:', error);
      }
    }
  }

  private broadcastSnapshot() {
    this.broadcast({
      type: 'snapshot',
      payload: this.getSnapshot(),
    });
  }

  private broadcastSummary() {
    this.broadcast({
      type: 'summary',
      payload: this.getSummary(),
    });
  }

  private emitLog(
    level: AleanImportLogLevel,
    message: string,
    options?: Partial<AleanImportLogItem>,
  ) {
    const logItem: AleanImportLogItem = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      level,
      message,
      href: options?.href,
      linkLabel: options?.linkLabel,
    };

    this.state.logs.push(logItem);

    this.broadcast({
      type: 'log',
      payload: logItem,
    });
    this.broadcastSummary();
  }

  private async run() {
    try {
      this.emitLog('info', 'Старт синхронизации объектов Alean');

      await getAuthorizedAleanService();

      const [cities, listingTypes, existingListings, hotels] = await Promise.all([
        prisma.city.findMany({
          select: {
            id: true,
            slug: true,
            name: true,
          },
        }),
        prisma.listingType.findMany({
          select: {
            id: true,
            value: true,
            name: true,
          },
        }),
        prisma.listing.findMany({
          where: {
            sourceType: 'ALEAN',
          },
          select: {
            id: true,
            CID: true,
            title: true,
            city: {
              select: {
                name: true,
              },
            },
            aleanListingData: {
              select: {
                CatalogID: true,
                CID: true,
                HotelName: true,
                TownName: true,
              },
            },
          },
        }),
        this.loadAbkhaziaHotels(),
      ]);

      const citiesBySlug = new Map(cities.map((city) => [city.slug, city] as const));
      const listingTypesByValue = new Map(listingTypes.map((type) => [type.value, type] as const));
      const hotelsByCatalogId = new Map(hotels.map((hotel) => [hotel.id, hotel] as const));
      const existingCatalogIds = new Set(
        existingListings
          .map((listing) => listing.aleanListingData?.CatalogID)
          .filter((catalogId): catalogId is number => typeof catalogId === 'number'),
      );
      const newHotels = hotels.filter((hotel) => !existingCatalogIds.has(hotel.id));

      this.state.totalExisting = existingListings.length;
      this.state.totalNew = newHotels.length;
      this.state.total = existingListings.length + newHotels.length;
      this.broadcastSummary();
      this.emitLog(
        'info',
        `Найдено существующих объектов: ${existingListings.length}. Новых объектов к выгрузке: ${newHotels.length}.`,
      );

      this.state.phase = 'updating-existing';
      this.broadcastSummary();
      this.emitLog('info', 'Старт обновления информации по существующим объектам');

      for (const existingListing of existingListings) {
        if (!existingListing.aleanListingData) {
          this.state.processed += 1;
          this.state.skipped += 1;
          this.broadcastSummary();
          this.emitLog(
            'warning',
            `Пропущен объект "${existingListing.title}": нет связанной записи AleanListingData.`,
          );
          continue;
        }

        const hotel = hotelsByCatalogId.get(existingListing.aleanListingData.CatalogID);

        if (!hotel) {
          const resultItem = buildResultItem({
            catalogId: existingListing.aleanListingData.CatalogID,
            cid: existingListing.aleanListingData.CID || existingListing.CID || 'unknown',
            title: existingListing.aleanListingData.HotelName || existingListing.title,
            cityName: existingListing.aleanListingData.TownName || existingListing.city.name,
          });

          this.state.processed += 1;
          this.state.missingInAlean += 1;
          this.state.missingListings.push(resultItem);
          this.broadcastSummary();
          this.broadcastSnapshot();
          this.emitLog('warning', `Объект удален из Alean: ${resultItem.title}`, {
            href: resultItem.href,
            linkLabel: 'Открыть объект',
          });
          continue;
        }

        try {
          const hotelDescription = await this.restService.getHotelDescription(hotel.id);
          const updatedListing = await this.updateExistingListing({
            existingListing,
            hotel,
            hotelDescription,
            citiesBySlug,
            listingTypesByValue,
          });

          this.state.processed += 1;
          this.state.updatedExisting += 1;
          this.broadcastSummary();
          this.emitLog('success', `Обновлен объект: ${updatedListing.title}`, {
            href: updatedListing.href,
            linkLabel: 'Открыть объект',
          });
        } catch (error) {
          this.state.processed += 1;
          this.state.failed += 1;
          this.broadcastSummary();
          this.emitLog(
            'error',
            `Ошибка обновления "${existingListing.aleanListingData.HotelName}": ${getErrorMessage(error)}`,
          );
        }
      }

      this.state.phase = 'importing-new';
      this.broadcastSummary();
      this.emitLog('info', 'Старт выгрузки новых объектов Alean');

      for (const hotel of newHotels) {
        try {
          const hotelDescription = await this.restService.getHotelDescription(hotel.id);
          const createdListing = await this.createListing({
            hotel,
            hotelDescription,
            citiesBySlug,
            listingTypesByValue,
          });

          this.state.processed += 1;
          this.state.created += 1;
          this.state.createdListings.push(createdListing);
          this.broadcastSummary();
          this.broadcastSnapshot();
          this.emitLog('success', `Создан новый объект: ${createdListing.title}`, {
            href: createdListing.href,
            linkLabel: 'Открыть объект',
          });
        } catch (error) {
          this.state.processed += 1;
          this.state.failed += 1;
          this.broadcastSummary();
          this.emitLog('error', `Ошибка импорта "${hotel.name}": ${getErrorMessage(error)}`);
        }
      }

      this.emitLog('info', 'Старт синхронизации фильтров Alean');
      const filtersComposeResult = await aleanFiltersComposer.compose();
      this.emitLog(
        'success',
        `Синхронизированы фильтры Alean: инфраструктура ${filtersComposeResult.infrastructureLinksCreated}, питание ${filtersComposeResult.foodLinksCreated}.`,
      );

      if (filtersComposeResult.unmatchedInfrastructureNames.length > 0) {
        this.emitLog(
          'warning',
          `Не сопоставлено названий инфраструктуры: ${filtersComposeResult.unmatchedInfrastructureNames.length}.`,
        );
      }

      if (filtersComposeResult.unmatchedFoodEntries.length > 0) {
        this.emitLog(
          'warning',
          `Не сопоставлено комбинаций питания: ${filtersComposeResult.unmatchedFoodEntries.length}.`,
        );
      }

      if (this.state.updatedExisting > 0 || this.state.created > 0) {
        await CacheUtils.updateCache();
        this.emitLog('success', 'Кэш каталога обновлен');
      }

      this.emitLog(
        'success',
        `Синхронизация завершена. Обновлено: ${this.state.updatedExisting}, новых: ${this.state.created}, удалено в Alean: ${this.state.missingInAlean}, ошибок: ${this.state.failed}`,
      );
    } catch (error) {
      const message = getErrorMessage(error);
      this.state.error = message;
      this.emitLog('error', `Выгрузка остановлена: ${message}`);
    } finally {
      this.state.isRunning = false;
      this.state.phase = 'completed';
      this.state.finishedAt = new Date().toISOString();
      this.broadcastSummary();
      this.broadcastSnapshot();
    }
  }

  private async loadAbkhaziaHotels() {
    const [resorts, hotels] = await Promise.all([
      this.restService.getResorts(),
      this.restService.getHotels(),
    ]);

    const abkhaziaResortIds = new Set(
      resorts.data.filter((resort) => resort.countryId === 5).map((resort) => resort.id),
    );
    const uniqueHotels = new Map<number, AleanHotelListItem>();

    for (const hotel of hotels.data) {
      if (abkhaziaResortIds.has(hotel.resortId)) {
        uniqueHotels.set(hotel.id, hotel);
      }
    }

    return [...uniqueHotels.values()];
  }

  private async updateExistingListing({
    existingListing,
    hotel,
    hotelDescription,
    citiesBySlug,
    listingTypesByValue,
  }: {
    existingListing: ExistingAleanListingItem;
    hotel: AleanHotelListItem;
    hotelDescription: AleanHotelDescription;
    citiesBySlug: Map<string, CityLookupItem>;
    listingTypesByValue: Map<string, ListingTypeLookupItem>;
  }) {
    const citySlug = getCitySlugByAleanResortId(hotel.resortId);
    const city = citySlug ? citiesBySlug.get(citySlug) : null;

    if (!city) {
      throw new Error(`Не найден город для resortId=${hotel.resortId}`);
    }

    const listingTypeSlug = getListingTypeSlug(hotelDescription.HotelTypeName);
    const listingType = listingTypesByValue.get(listingTypeSlug);

    if (!listingType) {
      throw new Error(`Не найден тип объекта для "${hotelDescription.HotelTypeName}"`);
    }

    const previousCID = existingListing.aleanListingData?.CID ?? existingListing.CID;

    if (!previousCID) {
      throw new Error(`У объекта ${existingListing.id} отсутствует CID`);
    }

    const {
      Coordinates,
      DistanceList,
      WorkPeriod,
      RoomCategoryList,
      MealList,
      InfrastructureObjectList,
      HotelImageList,
      ServiceList: _serviceList,
      EntertainmentServiceList: _entertainmentServiceList,
      SportServiceList: _sportServiceList,
      MedicalService: _medicalService,
      SPAServiceList: _spaServiceList,
      BeachList: _beachList,
      ForChildren: _forChildren,
      ConferenceCapabilities: _conferenceCapabilities,
      GroupHotelList: _groupHotelList,
      ...hotelMainData
    } = hotelDescription;

    const relatedHotelCIDs =
      previousCID === hotelMainData.CID ? [hotelMainData.CID] : [previousCID, hotelMainData.CID];

    await prisma.$transaction(async (tx) => {
      const existingRoomCategories = await tx.roomCategory.findMany({
        where: {
          hotelCID: {
            in: relatedHotelCIDs,
          },
        },
        select: {
          id: true,
          RoomCategoryCID: true,
        },
      });

      const existingRoomCategoryIdsByCID = new Map(
        existingRoomCategories
          .filter((room): room is { id: number; RoomCategoryCID: string } => !!room.RoomCategoryCID)
          .map((room) => [room.RoomCategoryCID, room.id] as const),
      );

      const existingRoomCategoryCIDs = new Set(
        existingRoomCategories
          .map((room) => room.RoomCategoryCID)
          .filter((cid): cid is string => !!cid),
      );

      await tx.listing.update({
        where: {
          id: existingListing.id,
        },
        data: {
          CID: hotelMainData.CID,
          title: hotelMainData.HotelName,
          address: hotelMainData.Address || 'Не указан',
          latitude: parseNumberOrZero(Coordinates?.Latitude),
          longitude: parseNumberOrZero(Coordinates?.Longitude),
          hotelLevel: parseLevel(hotelMainData.Level),
          cityId: city.id,
          typeId: listingType.id,
        },
      });

      await tx.aleanListingData.update({
        where: {
          listingId: existingListing.id,
        },
        data: {
          CatalogID: hotel.id,
          CID: hotelMainData.CID,
          HotelTypeCID: hotelMainData.HotelTypeCID,
          HotelTypeName: hotelMainData.HotelTypeName,
          HotelTypeShortName: hotelMainData.HotelTypeShortName,
          HotelCategoryCID: hotelMainData.HotelCategoryCID,
          HotelCategoryName: hotelMainData.HotelCategoryName,
          HotelName: hotelMainData.HotelName,
          HotelShortName: hotelMainData.HotelShortName,
          TownShortName: hotelMainData.TownShortName,
          TownName: hotelMainData.TownName,
          AreaName: hotelMainData.AreaName,
          RegionName: hotelMainData.RegionName,
          CountryName: hotelMainData.CountryName,
          Address: hotelMainData.Address,
          Level: hotelMainData.Level,
          DescriptionHTML: hotelMainData.Description,
          Announcement: hotelMainData.Announcement,
          AdvantagesHTML: hotelMainData.Advantages,
          QuantitySeats: hotelMainData.QuantitySeats,
          CheckInTime: hotelMainData.CheckInTime,
          CheckOutTime: hotelMainData.CheckOutTime,
          FirstLastService: hotelMainData.FirstLastService,
          BuiltYear: hotelMainData.BuiltYear,
          ReconstructionYear: hotelMainData.ReconstructionYear,
          PriceIncludesHTML: hotelMainData.PriceIncludes,
          ExtraChargedHTML: hotelMainData.ExtraCharged,
          SpecialRequirements: hotelMainData.SpecialRequirements,
          RequiredDocuments: hotelMainData.RequiredDocuments,
          AnimalsAllowed: hotelMainData.AnimalsAllowed,
          ChildrenCampCategory: hotelMainData.ChildrenCampCategory,
          Territory: hotelMainData.Territory,
          WaterSupply: hotelMainData.WaterSupply,
          HowToReachHTML: hotelMainData.HowToReach,
          VideoIFrame: hotelMainData.Video,
          MapUrl: hotelMainData.MapUrl,
          CoordinatesLatitude: Coordinates ? parseNumberOrZero(Coordinates.Latitude) : null,
          CoordinatesLongitude: Coordinates ? parseNumberOrZero(Coordinates.Longitude) : null,
          CoordinatesMaxZoom: Coordinates?.MaxZoom ?? null,
          WorkPeriodName: WorkPeriod?.Name,
          WorkPeriodDescription: WorkPeriod?.Description,
          WorkPeriodDescriptionUrl: WorkPeriod?.DescriptionUrl,
          InfrastructureObjectList: (InfrastructureObjectList ??
            []) as unknown as Prisma.InputJsonValue,
        },
      });

      await tx.hotelImage.deleteMany({
        where: {
          hotelCID: {
            in: relatedHotelCIDs,
          },
        },
      });

      for (const image of HotelImageList ?? []) {
        await tx.hotelImage.create({
          data: {
            Url: image.Url,
            Index: parseNumberOrNull(image.Index),
            Description: image.Description,
            hotelCID: hotelMainData.CID,
          },
        });
      }

      await tx.meal.deleteMany({
        where: {
          hotelCID: {
            in: relatedHotelCIDs,
          },
        },
      });

      for (const meal of MealList ?? []) {
        await tx.meal.create({
          data: {
            Period: meal.Period,
            System: meal.System,
            Kind: meal.Kind,
            Description: meal.Description,
            hotelCID: hotelMainData.CID,
          },
        });
      }

      await tx.distance.deleteMany({
        where: {
          hotelCID: {
            in: relatedHotelCIDs,
          },
        },
      });

      for (const distance of DistanceList ?? []) {
        await tx.distance.create({
          data: {
            Name: distance.Name,
            Distance: distance.Distance,
            hotelCID: hotelMainData.CID,
          },
        });
      }

      const apiRoomCategoryCIDs = new Set(
        (RoomCategoryList ?? [])
          .map((room) => room.RoomCategoryCID)
          .filter((cid): cid is string => !!cid),
      );

      for (const room of RoomCategoryList ?? []) {
        if (!room.RoomCategoryCID) {
          continue;
        }

        const roomPayload = {
          RoomCategoryShortName: room.RoomCategoryShortName,
          RoomCategoryName: room.RoomCategoryName,
          RoomCategoryDescription: room.RoomCategoryDescription,
          RoomTypeCID: room.RoomTypeCID,
          RoomTypeShortName: room.RoomTypeShortName,
          RoomTypeName: room.RoomTypeName,
          Quantity: room.Quantity,
          Building: room.Building,
          RoomArea: room.RoomArea,
          BaseSeatQuantity: parseNumberOrNull(room.BaseSeatQuantity),
          ExtSeatQuantity: parseNumberOrNull(room.ExtSeatQuantity),
          ExtSeatKind: room.ExtSeatKind,
          View: room.View,
          Announcement: room.Announcement,
          Inactive:
            typeof room.Inactive === 'string' ? room.Inactive === 'true' : room.Inactive || false,
          InteriorList: (room.InteriorList ?? []) as unknown as Prisma.InputJsonValue,
          hotelCID: hotelMainData.CID,
        };

        const existingRoomCategoryId = existingRoomCategoryIdsByCID.get(room.RoomCategoryCID);
        const roomCategory = existingRoomCategoryId
          ? await tx.roomCategory.update({
              where: {
                RoomCategoryCID: room.RoomCategoryCID,
              },
              data: roomPayload,
            })
          : await tx.roomCategory.create({
              data: {
                ...roomPayload,
                RoomCategoryCID: room.RoomCategoryCID,
              },
            });

        await tx.roomImage.deleteMany({
          where: {
            roomCategoryId: roomCategory.id,
          },
        });

        for (const image of room.RoomImageList ?? []) {
          await tx.roomImage.create({
            data: {
              Url: image.Url,
              Index: parseNumberOrNull(image.Index),
              Description: image.Description,
              roomCategoryId: roomCategory.id,
            },
          });
        }
      }

      for (const existingRoomCategoryCID of existingRoomCategoryCIDs) {
        if (!apiRoomCategoryCIDs.has(existingRoomCategoryCID)) {
          await tx.roomCategory.delete({
            where: {
              RoomCategoryCID: existingRoomCategoryCID,
            },
          });
        }
      }

      if (!RoomCategoryList?.length) {
        await tx.roomCategory.deleteMany({
          where: {
            hotelCID: {
              in: relatedHotelCIDs,
            },
          },
        });
      }
    });

    return buildResultItem({
      catalogId: hotel.id,
      cid: hotelMainData.CID,
      title: hotelMainData.HotelName,
      cityName: city.name,
    });
  }

  private async createListing({
    hotel,
    hotelDescription,
    citiesBySlug,
    listingTypesByValue,
  }: {
    hotel: AleanHotelListItem;
    hotelDescription: AleanHotelDescription;
    citiesBySlug: Map<string, CityLookupItem>;
    listingTypesByValue: Map<string, ListingTypeLookupItem>;
  }) {
    const citySlug = getCitySlugByAleanResortId(hotel.resortId);
    const city = citySlug ? citiesBySlug.get(citySlug) : null;

    if (!city) {
      throw new Error(`Не найден город для resortId=${hotel.resortId}`);
    }

    const listingTypeSlug = getListingTypeSlug(hotelDescription.HotelTypeName);
    const listingType = listingTypesByValue.get(listingTypeSlug);

    if (!listingType) {
      throw new Error(`Не найден тип объекта для "${hotelDescription.HotelTypeName}"`);
    }

    const {
      Coordinates,
      DistanceList,
      WorkPeriod,
      RoomCategoryList,
      MealList,
      InfrastructureObjectList,
      HotelImageList,
      ServiceList: _serviceList,
      EntertainmentServiceList: _entertainmentServiceList,
      SportServiceList: _sportServiceList,
      MedicalService: _medicalService,
      SPAServiceList: _spaServiceList,
      BeachList: _beachList,
      ForChildren: _forChildren,
      ConferenceCapabilities: _conferenceCapabilities,
      GroupHotelList: _groupHotelList,
      ...hotelMainData
    } = hotelDescription;

    await prisma.$transaction(async (tx) => {
      const listing = await tx.listing.create({
        data: {
          CID: hotelMainData.CID,
          title: hotelMainData.HotelName,
          address: hotelMainData.Address || 'Не указан',
          latitude: parseNumberOrZero(Coordinates?.Latitude),
          longitude: parseNumberOrZero(Coordinates?.Longitude),
          hotelLevel: parseLevel(hotelMainData.Level),
          sourceType: 'ALEAN',
          validated: true,
          cityId: city.id,
          typeId: listingType.id,
          managerId: 1,
          freshnessOverrideStart: new Date(),
          score: 2000,
        },
      });

      await tx.aleanListingData.create({
        data: {
          listingId: listing.id,
          CatalogID: hotel.id,
          CID: hotelMainData.CID,
          HotelTypeCID: hotelMainData.HotelTypeCID,
          HotelTypeName: hotelMainData.HotelTypeName,
          HotelTypeShortName: hotelMainData.HotelTypeShortName,
          HotelCategoryCID: hotelMainData.HotelCategoryCID,
          HotelCategoryName: hotelMainData.HotelCategoryName,
          HotelName: hotelMainData.HotelName,
          HotelShortName: hotelMainData.HotelShortName,
          TownShortName: hotelMainData.TownShortName,
          TownName: hotelMainData.TownName,
          AreaName: hotelMainData.AreaName,
          RegionName: hotelMainData.RegionName,
          CountryName: hotelMainData.CountryName,
          Address: hotelMainData.Address,
          Level: hotelMainData.Level,
          DescriptionHTML: hotelMainData.Description,
          Announcement: hotelMainData.Announcement,
          AdvantagesHTML: hotelMainData.Advantages,
          QuantitySeats: hotelMainData.QuantitySeats,
          CheckInTime: hotelMainData.CheckInTime,
          CheckOutTime: hotelMainData.CheckOutTime,
          FirstLastService: hotelMainData.FirstLastService,
          BuiltYear: hotelMainData.BuiltYear,
          ReconstructionYear: hotelMainData.ReconstructionYear,
          PriceIncludesHTML: hotelMainData.PriceIncludes,
          ExtraChargedHTML: hotelMainData.ExtraCharged,
          SpecialRequirements: hotelMainData.SpecialRequirements,
          RequiredDocuments: hotelMainData.RequiredDocuments,
          AnimalsAllowed: hotelMainData.AnimalsAllowed,
          ChildrenCampCategory: hotelMainData.ChildrenCampCategory,
          Territory: hotelMainData.Territory,
          WaterSupply: hotelMainData.WaterSupply,
          HowToReachHTML: hotelMainData.HowToReach,
          VideoIFrame: hotelMainData.Video,
          MapUrl: hotelMainData.MapUrl,
          CoordinatesLatitude: Coordinates ? parseNumberOrZero(Coordinates.Latitude) : null,
          CoordinatesLongitude: Coordinates ? parseNumberOrZero(Coordinates.Longitude) : null,
          CoordinatesMaxZoom: Coordinates?.MaxZoom ?? null,
          WorkPeriodName: WorkPeriod?.Name,
          WorkPeriodDescription: WorkPeriod?.Description,
          WorkPeriodDescriptionUrl: WorkPeriod?.DescriptionUrl,
          InfrastructureObjectList: (InfrastructureObjectList ??
            []) as unknown as Prisma.InputJsonValue,
        },
      });

      for (const image of HotelImageList ?? []) {
        await tx.hotelImage.create({
          data: {
            Url: image.Url,
            Index: parseNumberOrNull(image.Index),
            Description: image.Description,
            hotelCID: hotelMainData.CID,
          },
        });
      }

      for (const meal of MealList ?? []) {
        await tx.meal.create({
          data: {
            Period: meal.Period,
            System: meal.System,
            Kind: meal.Kind,
            Description: meal.Description,
            hotelCID: hotelMainData.CID,
          },
        });
      }

      for (const distance of DistanceList ?? []) {
        await tx.distance.create({
          data: {
            Name: distance.Name,
            Distance: distance.Distance,
            hotelCID: hotelMainData.CID,
          },
        });
      }

      for (const room of RoomCategoryList ?? []) {
        if (!room.RoomCategoryCID) {
          continue;
        }

        const roomCategory = await tx.roomCategory.create({
          data: {
            RoomCategoryShortName: room.RoomCategoryShortName,
            RoomCategoryName: room.RoomCategoryName,
            RoomCategoryDescription: room.RoomCategoryDescription,
            RoomTypeCID: room.RoomTypeCID,
            RoomTypeShortName: room.RoomTypeShortName,
            RoomTypeName: room.RoomTypeName,
            RoomCategoryCID: room.RoomCategoryCID,
            Quantity: room.Quantity,
            Building: room.Building,
            RoomArea: room.RoomArea,
            BaseSeatQuantity: parseNumberOrNull(room.BaseSeatQuantity),
            ExtSeatQuantity: parseNumberOrNull(room.ExtSeatQuantity),
            ExtSeatKind: room.ExtSeatKind,
            View: room.View,
            Announcement: room.Announcement,
            Inactive:
              typeof room.Inactive === 'string' ? room.Inactive === 'true' : room.Inactive || false,
            InteriorList: (room.InteriorList ?? []) as unknown as Prisma.InputJsonValue,
            hotelCID: hotelMainData.CID,
          },
        });

        for (const image of room.RoomImageList ?? []) {
          await tx.roomImage.create({
            data: {
              Url: image.Url,
              Index: parseNumberOrNull(image.Index),
              Description: image.Description,
              roomCategoryId: roomCategory.id,
            },
          });
        }
      }
    });

    return buildResultItem({
      catalogId: hotel.id,
      cid: hotelMainData.CID,
      title: hotelMainData.HotelName,
      cityName: city.name,
    });
  }
}

const globalKey = '__auraAleanImportService__' as const;
const globalScope = globalThis as typeof globalThis & {
  [globalKey]?: AleanImportService;
};

export const aleanImportService = globalScope[globalKey] ?? new AleanImportService();

if (!globalScope[globalKey]) {
  globalScope[globalKey] = aleanImportService;
}
