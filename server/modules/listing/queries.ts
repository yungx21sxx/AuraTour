import type {
  IListingItemResponse,
  ListingSourceType
} from '#shared/types/response/listing.response'
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types'
import { prisma } from '#server/db/prisma'
import { aleanPhotoUrl } from '#server/modules/alean/photo-url'

import { CacheUtils } from '#server/utils/cache.utils'
import { PriceUtils } from '#shared/utils/price.utils'

import {
  catalogDisplayRating,
  getAleanInfrastructureNames,
  mapDistanceList,
  serializeDate,
  sortPhotosByPosition,
  transformResponse
} from './map'

const priceUtils = new PriceUtils()

export async function getSimilarListings(typeId: number, listingId: number) {
  const listings = await prisma.listing.findMany({
    where: { typeId, validated: true },
    include: {
      aleanListingData: {
        include: {
          HotelImageList: true,
          DistanceList: true
        }
      },
      manualListingData: {
        include: {
          photos: true,
          rooms: true
        }
      },
      city: true,
      amenities: {
        include: {
          amenity: true
        }
      },
      _count: true
    },
    take: 10
  })
  const totalCount = await prisma.listing.count({
    where: { typeId }
  })
  const transformedListings = listings
    .map(listing => transformResponse(listing))
    .filter(i => i.id !== listingId)
  return {
    listings: transformedListings,
    totalCount
  }
}

export async function getListingsTypes() {
  const categories = await prisma.listingType.findMany({
    include: {
      listings: {
        orderBy: [
          {
            catalogPosition: {
              sort: 'asc',
              nulls: 'last'
            }
          }
        ],
        include: {
          manualListingData: {
            select: {
              photos: true,
              rooms: true
            }
          },
          aleanListingData: {
            select: {
              HotelImageList: true,
              DistanceList: true
            }
          },
          amenities: {
            include: {
              amenity: true
            }
          },
          food: {
            include: {
              food: true
            }
          },
          type: true,
          city: {
            include: {
              region: true
            }
          },

          reviews: true
        },
        take: 17
      },
      _count: true
    }
  })

  return categories.map(category => ({
    ...category,
    totalCount: category._count.listings,
    listings: category.listings
      .sort((left, right) => {
        if (left.catalogPosition == null && right.catalogPosition == null)
          return left.id - right.id
        if (left.catalogPosition == null)
          return 1
        if (right.catalogPosition == null)
          return -1
        return left.catalogPosition - right.catalogPosition || left.id - right.id
      })
      .map(listing => ({
        ...transformResponse(listing)
      }))
  }))
}

export async function getListingsForModeration() {
  const listings = await prisma.listing.findMany({
    where: {
      validated: false
    },
    include: {
      city: true,
      manualListingData: {
        include: {
          photos: true,
          pricePeriods: true,
          rooms: {
            include: {
              pricePeriods: true
            }
          }
        }
      },
      aleanListingData: {
        include: {
          HotelImageList: true,
          RoomCategoryList: {
            include: {
              pricePeriods: true
            }
          },
          DistanceList: true
        }
      },
      amenities: {
        include: {
          amenity: true
        }
      }
    }
  })
  return listings.map((listing) => {
    return {
      ...transformResponse(listing),
      dailyPrice: listing.minPrice,
      totalPrice: null
    }
  })
}

export async function getFavorites(listingIDs: number[]) {
  const listings = await prisma.listing.findMany({
    where: {
      id: {
        in: listingIDs
      }
    },
    include: {
      city: true,
      manualListingData: {
        include: {
          photos: true,
          flatProperties: true,
          rooms: true
        }
      },
      aleanListingData: {
        include: {
          HotelImageList: true,
          DistanceList: true
        }
      },
      amenities: {
        include: {
          amenity: true
        }
      }
    }
  })
  return listings.map((listing) => {
    return {
      ...transformResponse(listing),
      dailyPrice: listing.minPrice,
      totalPrice: null
    }
  })
}

export async function getListingsByIDs(
  IDs: number[],
  bookingInfo?: BookingInfoDTO
): Promise<IListingItemResponse[]> {
  // Получаем объявления с полными данными, включая оба типа источников
  const listings = await CacheUtils.getListingsByIDs(IDs)

  // Обрабатываем данные объявлений аналогично методу searchFilteredListings
  const calculatedListings = listings.map((listing) => {
    // Определяем тип объекта
    const isManual = !!listing.manualListingData
    const aleanData = listing.aleanListingData
    const manualData = listing.manualListingData
    const isHotelType = Boolean((manualData?.rooms?.length ?? 0) > 0 || aleanData)

    // Общие поля
    const baseData = {
      CID: aleanData ? aleanData.CID : null,
      id: listing.id,
      city: listing.city.name,
      address: listing.address,
      area: manualData ? manualData.area : null,
      places: manualData ? manualData.places : null,
      reviewCount: listing.reviews.length,
      createdAt: listing.createdAt,
      validated: listing.validated
    }

    const averageRating = catalogDisplayRating(
      isManual,
      listing.averageRating,
      listing.reviews.map(review => review.rating)
    )

    // Обработка медиа
    const photos = isManual
      ? sortPhotosByPosition(manualData?.photos).map(photo => photo.urlMin)
      : aleanData?.HotelImageList.map(img => aleanPhotoUrl(img)) || []

    const resolvedBookingInfo
      = bookingInfo
        ?? ({
          checkIn: new Date(),
          checkOut: new Date(Date.now() + 86400000),
          citySlug: null,
          peoples: 2
        } satisfies BookingInfoDTO)

    // Обработка цен
    const { priceData, calculatedPrice } = CacheUtils.calculatePrices(
      listing,
      resolvedBookingInfo,
      priceUtils
    )

    // Формирование объекта
    return {
      ...baseData,
      minPrice: calculatedPrice ?? listing.minPrice ?? 0,
      calculatedPrices: priceData,
      photos: photos.slice(0, 6), // Ограничиваем количество фото
      title: isManual
        ? listing.title
        : aleanData?.HotelName || '',
      roomCount: isManual
        ? (manualData?.roomCount ?? null)
        : null,
      seaDistance: listing.seaDistance,
      distanceList: !isManual
        ? mapDistanceList(aleanData?.DistanceList)
        : null,
      isHotelType,
      sourceType: isManual ? 'MANUAL' : ('ALEAN' as ListingSourceType),
      averageRating,
      avatar: null,
      infrastructure: isManual
        ? listing.infrastructure.map(item => item.infrastructure.name)
        : getAleanInfrastructureNames(aleanData?.InfrastructureObjectList),
      createdAt: serializeDate(listing.createdAt)
    }
  })

  return calculatedListings
}
