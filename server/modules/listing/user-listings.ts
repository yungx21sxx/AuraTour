import type {
  IListingCatalogResponse,
  ListingSourceType
} from '#shared/types/response/listing.response'
import type { CatalogCalculatedPrices } from '#shared/utils/price.utils'
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types'
import { prisma } from '#server/db/prisma'
import { aleanPhotoUrl } from '#server/modules/alean/photo-url'

import { PriceUtils } from '#shared/utils/price.utils'

import { catalogDisplayRating, mapDistanceList, serializeDate } from './map'

const priceUtils = new PriceUtils()

export async function getUserListings(id: number) {
  // Получаем объявления пользователя с полными данными
  const listings = await prisma.listing.findMany({
    where: {
      ownerId: id
    },
    include: {
      manualListingData: {
        include: {
          photos: true,
          pricePeriods: true,
          rooms: {
            include: {
              pricePeriods: true
            }
          },
          flatProperties: true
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
      },
      city: true,
      reviews: true
    }
  })

  // Создаем фиктивные данные для bookingInfo, так как они нужны для расчета цен
  const defaultBookingInfo: BookingInfoDTO = {
    checkIn: new Date(),
    checkOut: new Date(Date.now() + 86400000), // +1 день
    citySlug: null,
    peoples: 2
  }

  // Обрабатываем данные объявлений аналогично методу searchFilteredListings
  const calculatedListings = listings.map((listing) => {
    // Определяем тип объекта
    const isManual = !!listing.manualListingData
    const aleanData = listing.aleanListingData
    const manualData = listing.manualListingData
    const isHotelType = !!(isManual && manualData && manualData?.rooms?.length > 0)
    let calculatedMinPrice: null | number = null

    // Общие поля
    const baseData = {
      CID: aleanData ? aleanData.CID : null,
      id: listing.id,
      city: listing.city.name,
      score: listing.score,
      address: listing.address,
      area: manualData ? manualData.area : null,
      places: manualData ? manualData.places : null,
      reviewCount: listing.reviews.length,
      longitude: listing.longitude,
      latitude: listing.latitude,
      type: isManual ? 'manual' : 'partner',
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
      ? manualData?.photos.map(p => p.urlMin) || []
      : aleanData?.HotelImageList.map(img => aleanPhotoUrl(img)) || []

    // Обработка цен
    let priceData: CatalogCalculatedPrices | null = null
    if (isManual) {
      const pricePeriods = manualData?.rooms?.[0]?.pricePeriods ?? manualData?.pricePeriods ?? []
      const listingMinPrice = manualData?.rooms?.[0]?.minPrice ?? listing.minPrice
      priceData = priceUtils.calculateManualPrices(
        pricePeriods,
        listingMinPrice,
        defaultBookingInfo.checkIn,
        defaultBookingInfo.checkOut
      )
      calculatedMinPrice = listingMinPrice
    } else {
      const firstCategory = aleanData?.RoomCategoryList?.[0]
      priceData = priceUtils.calculateAleanPrices(
        firstCategory?.pricePeriods ?? [],
        firstCategory?.minPrice ?? null,
        defaultBookingInfo.checkIn,
        defaultBookingInfo.checkOut
      )
      calculatedMinPrice = firstCategory?.minPrice ?? null
    }

    // Получаем расстояние до моря
    const distanceList = !isManual
      ? mapDistanceList(aleanData?.DistanceList)
      : null

    // Формирование объекта
    return {
      ...baseData,
      minPrice: calculatedMinPrice ?? listing.minPrice ?? 0,
      calculatedPrices: priceData,
      photos,
      title: isManual
        ? listing.title
        : aleanData?.HotelName || '',
      places: isManual ? manualData?.places : null,
      roomCount: isManual
        ? (manualData?.roomCount ?? null)
        : null,
      seaDistance: listing.seaDistance,
      distanceList,
      isHotelType,
      sourceType: isManual ? 'MANUAL' : ('ALEAN' as ListingSourceType),
      averageRating
    }
  })

  // Возвращаем результат в формате, аналогичном searchFilteredListings
  return {
    count: calculatedListings.length,
    listings: calculatedListings.map(listing => ({
      CID: listing.CID,
      address: listing.address,
      city: listing.city,
      id: listing.id,
      photos: listing.photos.slice(0, 6),
      places: listing.places ?? null,
      score: listing.score,
      createdAt: serializeDate(listing.createdAt),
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
      infrastructure: null
    }))
  } as IListingCatalogResponse
}
