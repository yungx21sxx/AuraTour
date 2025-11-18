import type { FiltersDTO, GetAvailableListingsDTO, RoomCreateDTO } from '~~/types/dto.types';

import type { ListingCreateDTO } from '~/modules/Admin/ListingCRUD/types/dto.types';

import { prisma } from '#server/service/prisma.service';
import type { Listing, PricePeriod, Prisma, Room } from '@prisma/client';
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types';
import type { ListingWithAllRelations } from '#server/utils/cache.utils';
import { CacheUtils } from '#server/utils/cache.utils';
import type {
  IListingCatalogResponse,
  IListingItemResponse,
  IListingMapResponse,
  ListingSourceType,
} from '#shared/types/response/listing.response';
import type { CatalogCalculatedPrices } from '#shared/utils/price.utils';
import { PriceUtils } from '#shared/utils/price.utils';

type ListingResponse<T extends 'map' | 'list'> = T extends 'map'
  ? IListingMapResponse
  : IListingCatalogResponse;

class ListingsService {
  private priceUtils: PriceUtils;

  constructor() {
    this.priceUtils = new PriceUtils();
  }

  private getSeaDistanceString(
    manualSeaDistane: null | number,
    distanceList:
      | {
          Distance: string;
          Name: string;
        }[]
      | null,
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

  transformResponse(
    listing: ListingWithAllRelations,
    transformType: 'catalog' | 'listing',
    photoLimit: number = 1,
  ) {
    const isAlean = !!listing.aleanListingData;
    const isHotel = listing.sourceType === 'ALEAN' || listing?.manualListingData?.rooms?.length > 0;
    // Обрабатываем фото для разных источников
    const photos = isAlean
      ? (listing.aleanListingData?.HotelImageList || [])
          .sort((a, b) => (a.Index ?? 0) - (b.Index ?? 0))
          .map((img) => img.Url)
          .slice(0, photoLimit)
      : (listing.manualListingData?.photos || [])
          .sort((a, b) => a.position - b.position)
          .map((photo) => photo.urlMin)
          .slice(0, photoLimit);
    // Обрабатываем расстояния для Alean
    const distanceList = isAlean
      ? (listing.aleanListingData?.DistanceList || []).map((d) => ({
          Name: d.Name,
          Distance: d.Distance,
        }))
      : [];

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
      area: listing.manualListingData?.flatProperties?.area ?? null,
      title: listing.title,
      sourceType: isAlean ? 'ALEAN' : 'MANUAL',
      seaDistance: this.getSeaDistanceString(listing.seaDistance, distanceList),
      minPrice: listing.minPrice || 0,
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
      .map((listing) => this.transformResponse(listing, 'catalog'))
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

    for (let i = 0; i < categories.length; i++) {
      //@ts-ignore
      categories[i].totalCount = categories[i]._count.listings;

      //@ts-ignore
      categories[i].listings = categories[i].listings
        .sort((a, b) => b.score - a.score)
        .map((listing) => {
          const reviewCount = listing.reviews.length;
          const averageRating =
            listing.reviews.reduce((acc, curr) => acc + curr.rating, 0) / reviewCount || 0;
          const dailyPrice = listing.minPrice;
          return {
            ...this.transformResponse(listing, 'catalog'),
          };
        });
    }
    return categories;
  }

  async searchFilteredListings<T extends IListingMapResponse | IListingCatalogResponse>(
    bookingInfo: BookingInfoDTO,
    sortFilters: FiltersDTO,
    sortBy: GetAvailableListingsDTO['sortBy'] = 'popularity',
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
      return target === 'map' ? { count: 0, points: [] } : { listings: [], count: 0 };
    }

    const calculatedListings = listings.map((listing) => {
      // Определяем тип объекта
      const isManual = !!listing.manualListingData;
      const aleanData = listing.aleanListingData;
      const manualData = listing.manualListingData;
      const isHotelType = !!((manualData?.rooms && manualData?.rooms?.length > 0) || aleanData);
      const calculatedMinPrice: null | number = null;
      const infrastructure =
        aleanData && aleanData.InfrastructureObjectList
          ? aleanData.InfrastructureObjectList.map((i) => i.Name)
          : null;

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

      const manualPhotos =
        manualData?.photos.sort((a, b) => a.position - b.position).map((p) => p.urlMin) || [];
      // Обработка медиа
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
        roomCount: isManual ? manualData?.roomCount : null,
        distanceList: !isManual
          ? aleanData?.DistanceList.map((d) => ({
              Distance: d.Distance,
              Name: d.Name,
            }))
          : [],
        isHotelType,
        sourceType: isManual ? 'MANUAL' : 'ALEAN',
        averageRating: parseFloat(averageRating.toFixed(2)),
      };
    });

    // Сортировка
    const sortedListings = calculatedListings.sort((a, b) => {
      switch (sortBy) {
        case 'increase':
          // Получаем цены для сравнения, учитывая возможные null-значения
          const priceA = a.calculatedPrices?.dailyPrice ?? a.minPrice ?? 0;
          const priceB = b.calculatedPrices?.dailyPrice ?? b.minPrice ?? 0;
          return priceA - priceB;
        case 'decrease':
          // Получаем цены для сравнения, учитывая возможные null-значения
          const priceDescA = a.calculatedPrices?.dailyPrice ?? a.minPrice ?? 0;
          const priceDescB = b.calculatedPrices?.dailyPrice ?? b.minPrice ?? 0;
          return priceDescB - priceDescA;
        case 'early':
          return new Date(a.createdAt) < new Date(b.createdAt) ? -1 : 1;
        case 'last':
          return new Date(a.createdAt) > new Date(b.createdAt) ? -1 : 1;
        case 'popularity':
          return b.score - a.score;
        case 'sea-distance':
          const seaDistanceA = a.seaDistance || 0;
          const seaDistanceB = b.seaDistance || 0;
          return seaDistanceA - seaDistanceB;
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
      } as IListingCatalogResponse;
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
        })),
      } as IListingMapResponse;
    }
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
      rooms,
      pricePeriods,
      coords,
      cityId,
      typeId,
      videos,
      infrastructure,
      description,
      ...rest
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
        longitude: coords?.longitude,
        latitude: coords?.width,
      },
      include: {
        manualListingData: true,
      },
    });

    const normalizeField = (value: any) =>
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
        flatProperties: flatProperties ? { update: flatProperties } : undefined,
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
      const newRoomIds = roomsDto.filter((room) => room.id).map((room) => room.id);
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
      const photosWithPosition = [];

      for (let i = 0; i < roomPhotos.length; i++) {
        const currentPhoto = {
          ...roomPhotos[i],
          position: i,
        };
        photosWithPosition.push(currentPhoto);
      }

      const roomCreateQuery = {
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
        //@ts-ignore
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
        const createdRoom = await prisma.room.create({
          //@ts-ignore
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
        ...this.transformResponse(listing, 'catalog'),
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
        ...this.transformResponse(listing, 'catalog'),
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
      const distanceList = !isManual
        ? aleanData?.DistanceList.map((d) => ({
            Distance: d.Distance,
            Name: d.Name,
          }))
        : [];
      const seaDistance = this.getSeaDistanceString(listing.seaDistance, distanceList);

      // Формирование объекта
      return {
        ...baseData,
        minPrice: calculatedMinPrice ?? listing.minPrice ?? 0,
        calculatedPrices: priceData,
        photos,
        title: isManual ? listing.title : aleanData?.HotelName || '',
        places: isManual ? manualData?.places : null,
        roomCount: isManual ? manualData?.roomCount : null,
        seaDistance,
        distanceList: distanceList || null,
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
        createdAt: listing.createdAt,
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
      })),
    } as IListingCatalogResponse;
  }

  async getListingsByIDs(
    IDs: number[],
    bookingInfo?: BookingInfoDTO,
  ): Promise<IListingItemResponse[]> {
    // Используем дефолтные значения для bookingInfo, если они не предоставлены
    const effectiveBookingInfo: BookingInfoDTO = bookingInfo || {
      checkIn: new Date(),
      checkOut: new Date(Date.now() + 86400000), // +1 день
      citySlug: null,
      guests: 2,
    };

    // Получаем объявления с полными данными, включая оба типа источников
    const listings = await prisma.listing.findMany({
      where: {
        id: { in: IDs },
        validated: true,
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
        address: listing.address,
        area: manualData ? manualData.flatProperties?.area : null,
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
        ? manualData?.photos.sort((a, b) => a.position - b.position).map((p) => p.urlMin) || []
        : aleanData?.HotelImageList.map((img) => img.Url) || [];

      // Обработка цен
      let priceData: CatalogCalculatedPrices | null = null;
      if (isManual) {
        const pricePeriods = manualData?.rooms?.[0]?.pricePeriods ?? manualData?.pricePeriods ?? [];
        const listingMinPrice = manualData?.rooms?.[0]?.minPrice ?? listing.minPrice;
        priceData = this.priceUtils.calculateManualPrices(
          pricePeriods,
          listingMinPrice,
          effectiveBookingInfo.checkIn,
          effectiveBookingInfo.checkOut,
        );
        calculatedMinPrice = listingMinPrice;
      } else {
        const firstCategory = aleanData?.RoomCategoryList?.[0];
        priceData = this.priceUtils.calculateAleanPrices(
          firstCategory?.pricePeriods ?? [],
          firstCategory?.minPrice ?? null,
          effectiveBookingInfo.checkIn,
          effectiveBookingInfo.checkOut,
        );
        calculatedMinPrice = firstCategory?.minPrice ?? null;
      }

      // Формирование объекта
      return {
        ...baseData,
        minPrice: calculatedMinPrice ?? listing.minPrice ?? 0,
        calculatedPrices: priceData,
        photos: photos.slice(0, 6), // Ограничиваем количество фото
        title: isManual ? listing.title : aleanData?.HotelName || '',
        roomCount: isManual ? manualData?.roomCount : null,
        seaDistance: this.getSeaDistanceString(
          listing.seaDistance,
          isManual
            ? null
            : aleanData?.DistanceList.map((d) => ({
                Distance: d.Distance,
                Name: d.Name,
              })),
        ),
        distanceList: !isManual
          ? aleanData?.DistanceList.map((d) => ({
              Distance: d.Distance,
              Name: d.Name,
            }))
          : null,
        isHotelType,
        sourceType: isManual ? 'MANUAL' : ('ALEAN' as ListingSourceType),
        averageRating: parseFloat(averageRating.toFixed(2)),
      };
    });

    return calculatedListings;
  }
}

export default new ListingsService();
