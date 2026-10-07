import type { FiltersDTO } from '#shared/types/dto/filters.dto';
import type { ListingCreateDTO, RoomCreateDTO } from '#shared/types/dto/listing-create.dto';

import { prisma } from '#server/service/prisma.service';
import { CacheUtils } from '#server/utils/cache.utils';
import type {
  IListingCatalogResponse,
  IListingItemResponse,
  IListingMapResponse,
  ListingSourceType,
} from '#shared/types/response/listing.response';
import type { CatalogCalculatedPrices } from '#shared/utils/price.utils';
import { PriceUtils } from '#shared/utils/price.utils';
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types';
import type { Prisma } from '~~/prisma/generated/client';

type SearchSortBy = 'increase' | 'decrease' | 'popularity' | 'sea-distance' | 'early' | 'last';
type DistanceListItem = {
  Distance: string;
  Name: string;
};

type TransformableListing = {
  CID: string | null;
  id: number;
  address: string;
  title: string;
  sourceType: 'ALEAN' | 'MANUAL';
  seaDistance: number | null;
  minPrice: number | null;
  city: {
    name: string;
  };
  reviews?: Array<{
    rating: number;
  }>;
  manualListingData?: {
    places?: number | null;
    area?: number | null;
    roomCount?: number | null;
    rooms?: unknown[];
    photos?: Array<{
      position: number | null;
      urlMin: string;
    }>;
  } | null;
  aleanListingData?: {
    HotelName?: string | null;
    HotelImageList?: Array<{
      Index: number | null;
      Url: string;
    }>;
    DistanceList?: DistanceListItem[];
  } | null;
};

class ListingsService {
  private priceUtils: PriceUtils;

  constructor() {
    this.priceUtils = new PriceUtils();
  }

  private getSeaDistanceString(
    manualSeaDistane: null | number,
    distanceList: DistanceListItem[] | null,
  ) {
    if (manualSeaDistane) {
      return `${manualSeaDistane} м до моря`;
    }
    if (distanceList) {
      const seaItem = distanceList.find((i) => i.Name.toLowerCase().includes('мор'));
      if (seaItem) {
        return `${seaItem.Distance} м до моря`;
      }
    }
    return '';
  }

  private sortPhotosByPosition<T extends { position: number | null }>(photos: T[] = []): T[] {
    return [...photos].sort((left, right) => (left.position ?? 0) - (right.position ?? 0));
  }

  private serializeDate(value: Date | string | number): string {
    return (value instanceof Date ? value : new Date(value)).toISOString();
  }

  private mapDistanceList(distanceList?: DistanceListItem[] | null): DistanceListItem[] | null {
    return (
      distanceList?.map((item) => ({
        Distance: item.Distance,
        Name: item.Name,
      })) ?? null
    );
  }

  private getAleanInfrastructureNames(value: unknown): string[] | null {
    if (!Array.isArray(value)) {
      return null;
    }

    const names = value.flatMap((item) => {
      if (
        typeof item === 'object' &&
        item !== null &&
        'Name' in item &&
        typeof item.Name === 'string'
      ) {
        return [item.Name];
      }

      return [];
    });

    return names.length > 0 ? names : null;
  }

  transformResponse(listing: TransformableListing, photoLimit: number = 1) {
    const isAlean = !!listing.aleanListingData;
    const isHotel =
      listing.sourceType === 'ALEAN' || (listing.manualListingData?.rooms?.length ?? 0) > 0;
    const photos = isAlean
      ? (listing.aleanListingData?.HotelImageList || [])
          .sort((a, b) => (a.Index ?? 0) - (b.Index ?? 0))
          .map((img) => img.Url)
          .slice(0, photoLimit)
      : this.sortPhotosByPosition(listing.manualListingData?.photos)
          .map((photo) => photo.urlMin)
          .slice(0, photoLimit);
    const distanceList = this.mapDistanceList(listing.aleanListingData?.DistanceList);

    const reviewCount = listing.reviews?.length || 0;
    const averageRating = listing.reviews?.length
      ? listing.reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / listing.reviews.length
      : 0;
    return {
      CID: listing.CID ?? null,
      id: listing.id,
      address: listing.address,
      city: listing.city.name, // Предполагаем, что city имеет поле name
      photos,
      reviewCount,
      averageRating,
      isHotel,
      places: listing.manualListingData?.places ?? null,
      area: listing.manualListingData?.area ?? null,
      title: listing.title,
      sourceType: isAlean ? 'ALEAN' : 'MANUAL',
      seaDistance: this.getSeaDistanceString(listing.seaDistance, distanceList),
      minPrice: listing.minPrice ?? 0,
      calculatedPrices: null, // Здесь должна быть логика расчета
      roomCount: listing.manualListingData?.roomCount ?? null,
    };
  }

  async getSimilarListings(typeId: number, listingId: number) {
    const listings = await prisma.listing.findMany({
      where: { typeId, validated: true },
      include: {
        aleanListingData: {
          include: {
            HotelImageList: true,
            DistanceList: true,
          },
        },
        manualListingData: {
          include: {
            photos: true,
            rooms: true,
          },
        },
        city: true,
        amenities: {
          include: {
            amenity: true,
          },
        },
        _count: true,
      },
      take: 10,
    });
    const totalCount = await prisma.listing.count({
      where: { typeId },
    });
    const transformedListings = listings
      .map((listing) => this.transformResponse(listing))
      .filter((i) => i.id !== listingId);
    return {
      listings: transformedListings,
      totalCount,
    };
  }
  async getListingsTypes() {
    const categories = await prisma.listingType.findMany({
      include: {
        listings: {
          orderBy: [
            {
              score: 'desc',
            },
          ],
          include: {
            manualListingData: {
              select: {
                photos: true,
                rooms: true,
              },
            },
            aleanListingData: {
              select: {
                HotelImageList: true,
                DistanceList: true,
              },
            },
            amenities: {
              include: {
                amenity: true,
              },
            },
            food: {
              include: {
                food: true,
              },
            },
            type: true,
            city: {
              include: {
                region: true,
              },
            },

            reviews: true,
          },
          take: 17,
        },
        _count: true,
      },
    });

    return categories.map((category) => ({
      ...category,
      totalCount: category._count.listings,
      listings: category.listings
        .sort((a, b) => b.score - a.score)
        .map((listing) => ({
          ...this.transformResponse(listing),
        })),
    }));
  }

  async searchFilteredListings<T extends IListingMapResponse | IListingCatalogResponse>(
    bookingInfo: BookingInfoDTO,
    sortFilters: FiltersDTO,
    sortBy: SearchSortBy = 'popularity',
    target: 'map' | 'list',
    page: number,
    managerId: number | null,
  ): Promise<T> {
    const pageSize: number = 10;

    const listings = await CacheUtils.searchFilteredListingsFromCache(
      bookingInfo,
      sortFilters,
      managerId,
    );

    if (!listings) {
      return (target === 'map'
        ? { count: 0, points: [] }
        : { listings: [], count: 0 }) as unknown as T;
    }

    const calculatedListings = listings.map((listing) => {
      // Определяем тип объекта
      const isManual = !!listing.manualListingData;
      const aleanData = listing.aleanListingData;
      const manualData = listing.manualListingData;
      const isHotelType = Boolean((manualData?.rooms?.length ?? 0) > 0 || aleanData);
      const infrastructure = isManual
        ? listing.infrastructure.map((item) => item.infrastructure.name)
        : this.getAleanInfrastructureNames(aleanData?.InfrastructureObjectList);

      // Общие поля
      const baseData = {
        CID: aleanData ? aleanData.CID : null,
        id: listing.id,
        city: listing.city.name,
        score: listing.score,
        address: listing.address,
        area: manualData ? manualData.area : null,
        places: manualData ? manualData.area : null,
        seaDistance: listing.seaDistance,
        averageRating: 0,
        infrastructure: infrastructure,
        reviewCount: listing.reviews.length,
        longitude: listing.longitude,
        latitude: listing.latitude,
        type: isManual ? 'manual' : 'partner',
        createdAt: listing.createdAt,
        validated: listing.validated,
        fixScore: listing.fixScore,
      };

      // Расчет рейтинга
      const averageRating =
        listing.reviews.reduce((acc, curr) => acc + curr.rating, 0) / baseData.reviewCount || 0;

      const manualPhotos = this.sortPhotosByPosition(manualData?.photos).map(
        (photo) => photo.urlMin,
      );
      const photos = isManual
        ? manualPhotos
        : aleanData?.HotelImageList.map((img) => img.Url) || [];

      // Формирование объекта
      return {
        ...baseData,
        minPrice: listing.minPrice,
        calculatedPrices: listing.calculatedPrices,
        photos,
        title: isManual ? listing.title : aleanData?.HotelName || '',
        places: isManual ? manualData?.places : null,
        roomCount: isManual ? (manualData?.roomCount ?? null) : null,
        distanceList: !isManual ? this.mapDistanceList(aleanData?.DistanceList) : null,
        isHotelType,
        sourceType: isManual ? 'MANUAL' : 'ALEAN',
        averageRating: parseFloat(averageRating.toFixed(2)),
      };
    });

    // Сортировка
    const sortedListings = calculatedListings.sort((a, b) => {
      switch (sortBy) {
        case 'increase': {
          // Получаем цены для сравнения, учитывая возможные null-значения
          const priceA = a.calculatedPrices?.dailyPrice ?? a.minPrice ?? 0;
          const priceB = b.calculatedPrices?.dailyPrice ?? b.minPrice ?? 0;
          return priceA - priceB;
        }
        case 'decrease': {
          // Получаем цены для сравнения, учитывая возможные null-значения
          const priceDescA = a.calculatedPrices?.dailyPrice ?? a.minPrice ?? 0;
          const priceDescB = b.calculatedPrices?.dailyPrice ?? b.minPrice ?? 0;
          return priceDescB - priceDescA;
        }
        case 'early':
          return new Date(a.createdAt) < new Date(b.createdAt) ? -1 : 1;
        case 'last':
          return new Date(a.createdAt) > new Date(b.createdAt) ? -1 : 1;
        case 'popularity':
          return b.score - a.score;
        case 'sea-distance': {
          const seaDistanceA = a.seaDistance || 0;
          const seaDistanceB = b.seaDistance || 0;
          return seaDistanceA - seaDistanceB;
        }
        default:
          return 0;
      }
    });

    const paginatedListings = sortedListings.slice((page - 1) * pageSize, page * pageSize);

    if (target === 'list') {
      return {
        count: sortedListings.length,
        listings: paginatedListings.map((listing) => ({
          CID: listing.CID,
          address: listing.address,
          city: listing.city,
          id: listing.id,
          photos: listing.photos.slice(0, 6),
          places: listing.places ?? null,
          score: listing.score,
          createdAt: listing.createdAt,
          avatar: null,
          roomCount: listing.roomCount ?? null,
          area: listing.area,
          title: listing.title,
          seaDistance: listing.seaDistance,
          reviewCount: listing.reviewCount,
          averageRating: listing.averageRating,
          minPrice: listing.minPrice,
          calculatedPrices: listing.calculatedPrices,
          isHotelType: listing.isHotelType,
          sourceType: listing.sourceType as ListingSourceType,
          distanceList: listing.distanceList ?? null,
          validated: listing.validated,
          infrastructure: listing.infrastructure,
        })),
      } as unknown as T;
    }

    if (target === 'map') {
      return {
        count: sortedListings.length,
        points: sortedListings.map((listing) => ({
          address: listing.address,
          id: listing.id,
          latitude: listing.latitude,
          longitude: listing.longitude,
          calculatedPrices: listing.calculatedPrices,
          minPrice: listing.minPrice,
          isHotelType: listing.isHotelType,
        })),
      } as unknown as T;
    }

    throw new Error(`Unsupported target: ${target satisfies never}`);
  }

  async updateListing(
    listingDto: ListingCreateDTO,
    id: number,
    manualListingId: number,
    isHotelType: boolean,
    userRole: 'ADMIN' | 'MANAGER' | 'LANDLORD' | 'TOURIST',
  ) {
    const {
      amenities,
      managerId,
      foodOptions,
      ownerId,
      flatProperties,
      photos,
      places,
      rooms: _rooms,
      pricePeriods,
      coords,
      cityId,
      typeId,
      videos: _videos,
      infrastructure,
      description: _description,
    } = listingDto;

    const photosWithPosition = photos.map((photo, i) => ({
      ...photo,
      position: i,
    }));

    if (!id) throw new Error('Listing ID is required for update operation.');

    // Присваиваем роль владельцу, если нужно
    if (ownerId) {
      const owner = await prisma.user.findUnique({ where: { id: ownerId } });
      if (owner && !['ADMIN', 'MANAGER'].includes(owner.role)) {
        await prisma.user.update({
          where: { id: ownerId },
          data: { role: 'LANDLORD' },
        });
      }
    }

    // Обновляем базовую запись Listing
    if (coords.longitude === null || coords.width === null) {
      throw new Error('Listing coordinates are required for update operation.');
    }

    const updatedListing = await prisma.listing.update({
      where: { id },
      data: {
        title: listingDto.title,
        minPrice: listingDto.minPrice,
        seaDistance: listingDto.seaDistance,
        address: listingDto.address,
        city: { connect: { id: cityId } },
        type: { connect: { id: typeId } },
        manager: managerId ? { connect: { id: managerId } } : undefined,
        owner: ownerId ? { connect: { id: ownerId } } : { disconnect: true },
        longitude: coords.longitude,
        latitude: coords.width,
      },
      include: {
        manualListingData: true,
      },
    });

    const normalizeField = (value: number | null | undefined | '') =>
      value === '' || value === undefined || value === null || value === 0 ? null : value;

    // Обновляем ManualListingData
    const manualData = await prisma.manualListingData.update({
      where: { id: manualListingId },
      data: {
        description: listingDto.description,
        extraPlacesCount: normalizeField(listingDto.extraPlacesCount),
        extraPlaceFreeAge: normalizeField(listingDto.extraPlaceFreeAge),
        extraPlacePrice: normalizeField(listingDto.extraPlacePrice),
        minDaysOrder: listingDto.minDaysOrder,
        places: isHotelType ? 100 : places,
        roomCount: listingDto.roomCount,
        area: listingDto.area,
        foodDescription: listingDto.foodDescription,
        flatProperties: flatProperties
          ? { update: flatProperties }
          : isHotelType
            ? undefined
            : { delete: true },
      },
    });

    // Фото
    await Promise.all(
      photosWithPosition.map((photo) =>
        prisma.photo.update({
          where: { id: photo.photoId },
          data: {
            position: photo.position,
            listingId: manualData.id,
          },
        }),
      ),
    );

    // if (videos?.length) {
    // 	await prisma.video.createMany({
    // 		data: videos.map(video => ({
    // 			...video,
    // 			listingId: manualData.id
    // 		}))
    // 	});
    // }

    // Периоды цен
    await prisma.pricePeriod.deleteMany({
      where: { listingId: manualData.id },
    });
    await Promise.all(
      pricePeriods.map((period) =>
        prisma.pricePeriod.create({
          data: {
            ...period,
            listingId: manualData.id,
          },
        }),
      ),
    );

    // Удобства, питание, инфраструктура
    await prisma.listingAmenity.deleteMany({ where: { listingId: id } });
    await prisma.listingFood.deleteMany({ where: { listingId: id } });
    await prisma.listingInfrastructure.deleteMany({ where: { listingId: id } });

    await Promise.all(
      amenities.map((amenityId) =>
        prisma.listingAmenity.create({
          data: { listingId: id, amenityId },
        }),
      ),
    );

    await Promise.all(
      foodOptions.map((foodId) =>
        prisma.listingFood.create({
          data: { listingId: id, foodId },
        }),
      ),
    );

    await Promise.all(
      infrastructure.map((infrastructureId) =>
        prisma.listingInfrastructure.create({
          data: { listingId: id, infrastructureId },
        }),
      ),
    );

    // Валидация
    await prisma.listing.update({
      where: { id },
      data: {
        validated: ['ADMIN'].includes(userRole),
      },
    });

    return updatedListing;
  }

  async updateRooms(roomsDto: RoomCreateDTO[], listingId: number) {
    const existingRooms = await prisma.room.findMany({
      where: { listingId },
    });

    if (existingRooms.length > 0) {
      const existingRoomIds = existingRooms.map((room) => room.id);
      const newRoomIds = roomsDto.flatMap((room) => (room.id ? [room.id] : []));
      const roomIdsToDelete = existingRoomIds.filter((id) => !newRoomIds.includes(id));

      // Шаг 3: Удаление неактуальных номеров
      await prisma.room.deleteMany({
        where: {
          id: { in: roomIdsToDelete },
        },
      });
    }
    // Шаг 2: Определение номеров, которые необходимо удалить

    for (const room of roomsDto) {
      const {
        id: roomId,
        amenities: roomAmenities,
        photos: roomPhotos,
        pricePeriods: roomPricePeriods,
        ...roomData
      } = room;
      const photosWithPosition = roomPhotos.map((photo, index) => ({
        ...photo,
        position: index,
      }));

      const roomCreateQuery: Prisma.RoomCreateInput = {
        ...roomData,
        pricePeriods: {
          create: roomPricePeriods.map((period) => ({
            price: period.price,
            startDay: period.startDay,
            endDay: period.endDay,
            startMonth: period.startMonth,
            endMonth: period.endMonth,
          })),
        },
        amenities: {
          create: roomAmenities.map((i) => ({ name: i })),
        },
        listing: {
          connect: {
            id: listingId,
          },
        },
      };

      if (roomPhotos.length > 0) {
        roomCreateQuery.photos = {
          connect: photosWithPosition.map((photo) => ({ id: photo.photoId })),
        };
      }

      if (roomId && existingRooms.find((room) => room.id === roomId)) {
        await prisma.pricePeriod.deleteMany({
          where: {
            roomId: roomId,
          },
        });
        await prisma.roomAmenity.deleteMany({
          where: {
            roomId: roomId,
          },
        });
        await prisma.room.update({
          where: { id: roomId },
          data: {
            ...roomData,
            listingId,
            pricePeriods: {
              create: roomPricePeriods.map((period) => ({
                price: period.price,
                startDay: period.startDay,
                endDay: period.endDay,
                startMonth: period.startMonth,
                endMonth: period.endMonth,
              })),
            },
            photos: {
              connect: photosWithPosition.map((photo) => ({ id: photo.photoId })),
            },
            amenities: {
              create: roomAmenities.map((i) => ({ name: i })),
            },
          },
        });
        for (const listingPhoto of photosWithPosition) {
          await prisma.photo.update({
            where: { id: listingPhoto.photoId },
            data: {
              position: listingPhoto.position,
            },
          });
        }
      } else {
        // Создание нового номера
        await prisma.room.create({
          data: roomCreateQuery,
        });
      }
    }
  }

  async getListingsForModeration() {
    const listings = await prisma.listing.findMany({
      where: {
        validated: false,
      },
      include: {
        city: true,
        manualListingData: {
          include: {
            photos: true,
            pricePeriods: true,
            rooms: {
              include: {
                pricePeriods: true,
              },
            },
          },
        },
        aleanListingData: {
          include: {
            HotelImageList: true,
            RoomCategoryList: {
              include: {
                pricePeriods: true,
              },
            },
            DistanceList: true,
          },
        },
        amenities: {
          include: {
            amenity: true,
          },
        },
      },
    });
    return listings.map((listing) => {
      return {
        ...this.transformResponse(listing),
        dailyPrice: listing.minPrice,
        totalPrice: null,
      };
    });
  }

  async getFavorites(listingIDs: number[]) {
    const listings = await prisma.listing.findMany({
      where: {
        id: {
          in: listingIDs,
        },
      },
      include: {
        city: true,
        manualListingData: {
          include: {
            photos: true,
            flatProperties: true,
            rooms: true,
          },
        },
        aleanListingData: {
          include: {
            HotelImageList: true,
            DistanceList: true,
          },
        },
        amenities: {
          include: {
            amenity: true,
          },
        },
      },
    });
    return listings.map((listing) => {
      return {
        ...this.transformResponse(listing),
        dailyPrice: listing.minPrice,
        totalPrice: null,
      };
    });
  }

  async getUserListings(id: number) {
    // Получаем объявления пользователя с полными данными
    const listings = await prisma.listing.findMany({
      where: {
        ownerId: id,
      },
      include: {
        manualListingData: {
          include: {
            photos: true,
            pricePeriods: true,
            rooms: {
              include: {
                pricePeriods: true,
              },
            },
            flatProperties: true,
          },
        },
        aleanListingData: {
          include: {
            HotelImageList: true,
            RoomCategoryList: {
              include: {
                pricePeriods: true,
              },
            },
            DistanceList: true,
          },
        },
        amenities: {
          include: {
            amenity: true,
          },
        },
        city: true,
        reviews: true,
      },
    });

    // Создаем фиктивные данные для bookingInfo, так как они нужны для расчета цен
    const defaultBookingInfo: BookingInfoDTO = {
      checkIn: new Date(),
      checkOut: new Date(Date.now() + 86400000), // +1 день
      citySlug: null,
      peoples: 2,
    };

    // Обрабатываем данные объявлений аналогично методу searchFilteredListings
    const calculatedListings = listings.map((listing) => {
      // Определяем тип объекта
      const isManual = !!listing.manualListingData;
      const aleanData = listing.aleanListingData;
      const manualData = listing.manualListingData;
      const isHotelType = !!(isManual && manualData && manualData?.rooms?.length > 0);
      let calculatedMinPrice: null | number = null;

      // Общие поля
      const baseData = {
        CID: aleanData ? aleanData.CID : null,
        id: listing.id,
        city: listing.city.name,
        score: listing.score,
        address: listing.address,
        area: manualData ? manualData.area : null,
        places: manualData ? manualData.places : null,
        averageRating: 0,
        reviewCount: listing.reviews.length,
        longitude: listing.longitude,
        latitude: listing.latitude,
        type: isManual ? 'manual' : 'partner',
        createdAt: listing.createdAt,
        validated: listing.validated,
      };

      // Расчет рейтинга
      const averageRating =
        listing.reviews.reduce((acc, curr) => acc + curr.rating, 0) / baseData.reviewCount || 0;

      // Обработка медиа
      const photos = isManual
        ? manualData?.photos.map((p) => p.urlMin) || []
        : aleanData?.HotelImageList.map((img) => img.Url) || [];

      // Обработка цен
      let priceData: CatalogCalculatedPrices | null = null;
      if (isManual) {
        const pricePeriods = manualData?.rooms?.[0]?.pricePeriods ?? manualData?.pricePeriods ?? [];
        const listingMinPrice = manualData?.rooms?.[0]?.minPrice ?? listing.minPrice;
        priceData = this.priceUtils.calculateManualPrices(
          pricePeriods,
          listingMinPrice,
          defaultBookingInfo.checkIn,
          defaultBookingInfo.checkOut,
        );
        calculatedMinPrice = listingMinPrice;
      } else {
        const firstCategory = aleanData?.RoomCategoryList?.[0];
        priceData = this.priceUtils.calculateAleanPrices(
          firstCategory?.pricePeriods ?? [],
          firstCategory?.minPrice ?? null,
          defaultBookingInfo.checkIn,
          defaultBookingInfo.checkOut,
        );
        calculatedMinPrice = firstCategory?.minPrice ?? null;
      }

      // Получаем расстояние до моря
      const distanceList = !isManual ? this.mapDistanceList(aleanData?.DistanceList) : null;

      // Формирование объекта
      return {
        ...baseData,
        minPrice: calculatedMinPrice ?? listing.minPrice ?? 0,
        calculatedPrices: priceData,
        photos,
        title: isManual ? listing.title : aleanData?.HotelName || '',
        places: isManual ? manualData?.places : null,
        roomCount: isManual ? (manualData?.roomCount ?? null) : null,
        seaDistance: listing.seaDistance,
        distanceList,
        isHotelType,
        sourceType: isManual ? 'MANUAL' : ('ALEAN' as ListingSourceType),
        averageRating: parseFloat(averageRating.toFixed(2)),
      };
    });

    // Возвращаем результат в формате, аналогичном searchFilteredListings
    return {
      count: calculatedListings.length,
      listings: calculatedListings.map((listing) => ({
        CID: listing.CID,
        address: listing.address,
        city: listing.city,
        id: listing.id,
        photos: listing.photos.slice(0, 6),
        places: listing.places ?? null,
        score: listing.score,
        createdAt: this.serializeDate(listing.createdAt),
        avatar: null,
        roomCount: listing.roomCount ?? null,
        area: listing.area,
        title: listing.title,
        seaDistance: listing.seaDistance,
        reviewCount: listing.reviewCount,
        averageRating: listing.averageRating,
        minPrice: listing.minPrice ?? 0,
        calculatedPrices: listing.calculatedPrices,
        isHotelType: listing.isHotelType,
        sourceType: listing.sourceType,
        distanceList: listing.distanceList ?? null,
        validated: listing.validated,
        infrastructure: null,
      })),
    } as IListingCatalogResponse;
  }

  async getListingsByIDs(
    IDs: number[],
    bookingInfo?: BookingInfoDTO,
  ): Promise<IListingItemResponse[]> {
    // Получаем объявления с полными данными, включая оба типа источников
    const listings = await CacheUtils.getListingsByIDs(IDs);

    // Обрабатываем данные объявлений аналогично методу searchFilteredListings
    const calculatedListings = listings.map((listing) => {
      // Определяем тип объекта
      const isManual = !!listing.manualListingData;
      const aleanData = listing.aleanListingData;
      const manualData = listing.manualListingData;
      const isHotelType = Boolean((manualData?.rooms?.length ?? 0) > 0 || aleanData);

      // Общие поля
      const baseData = {
        CID: aleanData ? aleanData.CID : null,
        id: listing.id,
        city: listing.city.name,
        address: listing.address,
        area: manualData ? manualData.area : null,
        places: manualData ? manualData.places : null,
        averageRating: 0,
        reviewCount: listing.reviews.length,
        createdAt: listing.createdAt,
        validated: listing.validated,
      };

      // Расчет рейтинга
      const averageRating =
        listing.reviews.reduce((acc, curr) => acc + curr.rating, 0) / baseData.reviewCount || 0;

      // Обработка медиа
      const photos = isManual
        ? this.sortPhotosByPosition(manualData?.photos).map((photo) => photo.urlMin)
        : aleanData?.HotelImageList.map((img) => img.Url) || [];

      const resolvedBookingInfo =
        bookingInfo ??
        ({
          checkIn: new Date(),
          checkOut: new Date(Date.now() + 86400000),
          citySlug: null,
          peoples: 2,
        } satisfies BookingInfoDTO);

      // Обработка цен
      const { priceData, calculatedPrice } = CacheUtils.calculatePrices(
        listing,
        resolvedBookingInfo,
        this.priceUtils,
      );

      // Формирование объекта
      return {
        ...baseData,
        minPrice: calculatedPrice ?? listing.minPrice ?? 0,
        calculatedPrices: priceData,
        photos: photos.slice(0, 6), // Ограничиваем количество фото
        title: isManual ? listing.title : aleanData?.HotelName || '',
        roomCount: isManual ? (manualData?.roomCount ?? null) : null,
        seaDistance: listing.seaDistance,
        distanceList: !isManual ? this.mapDistanceList(aleanData?.DistanceList) : null,
        isHotelType,
        sourceType: isManual ? 'MANUAL' : ('ALEAN' as ListingSourceType),
        averageRating: parseFloat(averageRating.toFixed(2)),
        avatar: null,
        infrastructure: isManual
          ? listing.infrastructure.map((item) => item.infrastructure.name)
          : this.getAleanInfrastructureNames(aleanData?.InfrastructureObjectList),
        createdAt: this.serializeDate(listing.createdAt),
      };
    });

    return calculatedListings;
  }
}

export default new ListingsService();
