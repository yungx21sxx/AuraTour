import type { FiltersDTO } from '#shared/types/dto/filters.dto'
import type {
  IListingCatalogResponse,
  IListingMapResponse,
  ListingSourceType
} from '#shared/types/response/listing.response'
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types'
import { prisma } from '#server/db/prisma'
import { aleanPhotoUrl } from '#server/modules/alean/photo-url'
import { CacheUtils } from '#server/utils/cache.utils'

import { getAleanInfrastructureNames, mapDistanceList, sortPhotosByPosition } from './map'

type SearchSortBy = 'increase' | 'decrease' | 'popularity' | 'sea-distance' | 'early' | 'last'

export async function searchFilteredListings<
  T extends IListingMapResponse | IListingCatalogResponse
>(
  bookingInfo: BookingInfoDTO,
  sortFilters: FiltersDTO,
  sortBy: SearchSortBy = 'popularity',
  target: 'map' | 'list',
  page: number,
  managerId: number | null
): Promise<T> {
  const pageSize: number = 10

  const listings = await CacheUtils.searchFilteredListingsFromCache(
    bookingInfo,
    sortFilters,
    managerId
  )

  if (!listings) {
    return (target === 'map'
      ? { count: 0, points: [] }
      : { listings: [], count: 0 }) as unknown as T
  }

  const ratedReviews = await prisma.review.groupBy({
    by: ['listingId'],
    where: {
      rating: { not: null }
    },
    _avg: { rating: true }
  })
  const manualRatings = new Map(
    ratedReviews.map(row => [
      row.listingId,
      row._avg.rating == null
        ? 0
        : Number((row._avg.rating * 2).toFixed(1))
    ])
  )

  const calculatedListings = listings.map((listing) => {
    // Определяем тип объекта
    const isManual = !!listing.manualListingData
    const aleanData = listing.aleanListingData
    const manualData = listing.manualListingData
    const isHotelType = Boolean((manualData?.rooms?.length ?? 0) > 0 || aleanData)
    const infrastructure = isManual
      ? listing.infrastructure.map(item => item.infrastructure.name)
      : getAleanInfrastructureNames(aleanData?.InfrastructureObjectList)

    // Общие поля
    const baseData = {
      CID: aleanData ? aleanData.CID : null,
      id: listing.id,
      city: listing.city.name,
      score: listing.score,
      catalogPosition: listing.catalogPosition,
      cityPosition: listing.cityPosition,
      address: listing.address,
      area: manualData ? manualData.area : null,
      places: manualData ? manualData.area : null,
      seaDistance: listing.seaDistance,
      infrastructure,
      reviewCount: listing.reviews.length,
      longitude: listing.longitude,
      latitude: listing.latitude,
      type: isManual ? 'manual' : 'partner',
      createdAt: listing.createdAt,
      validated: listing.validated,
      fixScore: listing.fixScore
    }

    const averageRating = isManual
      ? (manualRatings.get(listing.id) ?? 0)
      : (listing.averageRating ?? 0)

    const manualPhotos = sortPhotosByPosition(manualData?.photos).map(photo => photo.urlMin)
    const photos = isManual
      ? manualPhotos
      : aleanData?.HotelImageList.map(img => aleanPhotoUrl(img)) || []

    // Формирование объекта
    return {
      ...baseData,
      minPrice: listing.minPrice,
      calculatedPrices: listing.calculatedPrices,
      photos,
      title: isManual
        ? listing.title
        : aleanData?.HotelName || '',
      places: isManual ? manualData?.places : null,
      roomCount: isManual
        ? (manualData?.roomCount ?? null)
        : null,
      distanceList: !isManual
        ? mapDistanceList(aleanData?.DistanceList)
        : null,
      isHotelType,
      sourceType: isManual ? 'MANUAL' : 'ALEAN',
      averageRating
    }
  })

  // Сортировка
  const sortedListings = calculatedListings.sort((a, b) => {
    switch (sortBy) {
      case 'increase': {
        // Получаем цены для сравнения, учитывая возможные null-значения
        const priceA = a.calculatedPrices?.dailyPrice ?? a.minPrice ?? 0
        const priceB = b.calculatedPrices?.dailyPrice ?? b.minPrice ?? 0
        return priceA - priceB
      }
      case 'decrease': {
        // Получаем цены для сравнения, учитывая возможные null-значения
        const priceDescA = a.calculatedPrices?.dailyPrice ?? a.minPrice ?? 0
        const priceDescB = b.calculatedPrices?.dailyPrice ?? b.minPrice ?? 0
        return priceDescB - priceDescA
      }
      case 'early':
        return new Date(a.createdAt) < new Date(b.createdAt)
          ? -1
          : 1
      case 'last':
        return new Date(a.createdAt) > new Date(b.createdAt)
          ? -1
          : 1
      case 'popularity': {
        const byCity = Boolean(bookingInfo.citySlug) && (sortFilters.housingTypesId?.length ?? 0) === 0
        const leftPosition = byCity
          ? a.cityPosition
          : a.catalogPosition
        const rightPosition = byCity
          ? b.cityPosition
          : b.catalogPosition
        if (leftPosition == null && rightPosition == null)
          return a.id - b.id
        if (leftPosition == null)
          return 1
        if (rightPosition == null)
          return -1
        return leftPosition - rightPosition || a.id - b.id
      }
      case 'sea-distance': {
        const seaDistanceA = a.seaDistance || 0
        const seaDistanceB = b.seaDistance || 0
        return seaDistanceA - seaDistanceB
      }
      default:
        return 0
    }
  })

  const paginatedListings = sortedListings.slice((page - 1) * pageSize, page * pageSize)

  if (target === 'list') {
    return {
      count: sortedListings.length,
      listings: paginatedListings.map(listing => ({
        CID: listing.CID,
        address: listing.address,
        city: listing.city,
        id: listing.id,
        photos: listing.photos.slice(0, 6),
        places: listing.places ?? null,
        score: listing.score,
        catalogPosition: listing.catalogPosition,
        cityPosition: listing.cityPosition,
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
        infrastructure: listing.infrastructure
      }))
    } as unknown as T
  }

  if (target === 'map') {
    return {
      count: sortedListings.length,
      points: sortedListings.map(listing => ({
        address: listing.address,
        id: listing.id,
        latitude: listing.latitude,
        longitude: listing.longitude,
        calculatedPrices: listing.calculatedPrices,
        minPrice: listing.minPrice,
        isHotelType: listing.isHotelType
      }))
    } as unknown as T
  }

  throw new Error(`Unsupported target: ${target satisfies never}`)
}
