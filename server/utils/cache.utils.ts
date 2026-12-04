import type { Prisma } from '~~/prisma/generated/client'
import type { FiltersDTO } from '#shared/types/dto/filters.dto'
import type { CatalogCalculatedPrices } from '#shared/utils/price.utils'
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types'
import { prisma } from '#server/db/prisma'
import { PriceUtils } from '#shared/utils/price.utils'

const listingWithIncludes = {
  include: {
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
      include: { amenity: true }
    },
    infrastructure: {
      include: { infrastructure: true }
    },
    food: {
      include: { food: true }
    },
    city: {
      include: { region: true }
    },
    reviews: {
      select: { rating: true }
    }
  }
} satisfies Prisma.ListingDefaultArgs

export type ListingWithAllRelations = Prisma.ListingGetPayload<typeof listingWithIncludes> & {
  calculatedPrices: CatalogCalculatedPrices | null
}

type ManualListingData = NonNullable<ListingWithAllRelations['manualListingData']>
type ManualRoom = ManualListingData['rooms'][number]
type AleanListingData = NonNullable<ListingWithAllRelations['aleanListingData']>
type AleanRoomCategory = AleanListingData['RoomCategoryList'][number]

export class CacheUtils {
  static async updateCache() {
    const storage = useStorage('listings')
    const listings = await prisma.listing.findMany({
      include: {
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
          include: { amenity: true }
        },
        infrastructure: {
          include: { infrastructure: true }
        },
        food: {
          include: { food: true }
        },
        city: {
          include: { region: true }
        },

        reviews: {
          select: { rating: true }
        }
      }
    })

    const normalizedListings = listings.map(listing => ({
      ...listing,
      calculatedPrices: null
    }))
    await storage.set<ListingWithAllRelations[]>('listings', normalizedListings)
  }

  static async getCachedCatalog(): Promise<ListingWithAllRelations[] | null> {
    return useStorage('listings').get<ListingWithAllRelations[]>('listings')
  }

  static async getListingsByIDs(IDs: number[]): Promise<ListingWithAllRelations[]> {
    const listings = await this.getCachedCatalog()

    if (!listings || IDs.length === 0) {
      return []
    }

    // Создаем Map для O(1) lookup вместо O(n)
    const listingsMap = new Map(listings.map(listing => [listing.id, listing]))

    // Возвращаем в том же порядке что и IDs
    return IDs.map(id => listingsMap.get(id)).filter(
      (listing): listing is ListingWithAllRelations => Boolean(listing)
    )
  }

  static async getCachedSearchData(): Promise<ListingWithAllRelations[] | null> {
    const listings = await this.getCachedCatalog()
    if (!listings)
      return null
    return listings.filter(listing => [2, 3, 8].includes(listing.typeId))
  }

  static async searchFilteredListingsFromCache(
    bookingInfo: BookingInfoDTO,
    sortFilters: FiltersDTO,
    managerId: number | null
  ): Promise<ListingWithAllRelations[]> {
    const listings = await this.getCachedCatalog()
    const priceUtils = new PriceUtils()

    if (!listings)
      return []

    return listings.filter((listing) => {
      if (!this.matchesListingTypes(listing, sortFilters))
        return false
      if (!this.matchesPeoples(listing, bookingInfo))
        return false
      if (!this.matchesCity(listing, bookingInfo))
        return false
      if (!listing.validated)
        return false
      if (!this.matchesManager(listing, managerId))
        return false
      if (!this.matchesAmenities(listing, sortFilters))
        return false
      if (!this.matchesFoods(listing, sortFilters))
        return false
      if (!this.matchesHousingTypes(listing, sortFilters))
        return false
      if (!this.matchesInfrastructure(listing, sortFilters))
        return false
      if (!this.matchesRoomCount(listing, sortFilters))
        return false
      return this.applyPriceFilter(listing, bookingInfo, sortFilters, priceUtils)
    })
  }

  private static matchesListingTypes(listing: ListingWithAllRelations, sortFilters: FiltersDTO) {
    if (!sortFilters.listingTypes || sortFilters.listingTypes.length === 0)
      return true
    return sortFilters.listingTypes.includes(listing.sourceType)
  }

  private static matchesPeoples(listing: ListingWithAllRelations, bookingInfo: BookingInfoDTO) {
    if (!bookingInfo.peoples || bookingInfo.peoples <= 0)
      return true
    if (listing.sourceType === 'ALEAN')
      return true
    const manualData = listing.manualListingData
    if (!manualData)
      return true
    if (manualData.rooms.length > 0)
      return true
    return !manualData.places || manualData.places >= bookingInfo.peoples
  }

  private static matchesCity(listing: ListingWithAllRelations, bookingInfo: BookingInfoDTO) {
    if (!bookingInfo.citySlug)
      return true
    return listing.city.slug === bookingInfo.citySlug
  }

  private static matchesManager(listing: ListingWithAllRelations, managerId: number | null) {
    if (!managerId)
      return true
    return listing.managerId === managerId
  }

  private static matchesAmenities(listing: ListingWithAllRelations, sortFilters: FiltersDTO) {
    if (sortFilters.amenitiesId.length === 0)
      return true
    const amenityIds = listing.amenities.map(amenity => amenity.amenityId)
    return sortFilters.amenitiesId.every(id => amenityIds.includes(id))
  }

  private static matchesFoods(listing: ListingWithAllRelations, sortFilters: FiltersDTO) {
    if (sortFilters.foodsId.length === 0)
      return true
    const foodIds = listing.food.map(food => food.foodId)
    return sortFilters.foodsId.every(id => foodIds.includes(id))
  }

  private static matchesHousingTypes(listing: ListingWithAllRelations, sortFilters: FiltersDTO) {
    if (sortFilters.housingTypesId.length === 0)
      return true
    return sortFilters.housingTypesId.includes(listing.typeId)
  }

  private static matchesInfrastructure(listing: ListingWithAllRelations, sortFilters: FiltersDTO) {
    if (sortFilters.infrastructureId.length === 0)
      return true
    const infraIds = (listing.infrastructure ?? []).map(infra => infra.infrastructureId)
    return sortFilters.infrastructureId.every(id => infraIds.includes(id))
  }

  private static matchesRoomCount(listing: ListingWithAllRelations, sortFilters: FiltersDTO) {
    if (!sortFilters.minRoomCount)
      return true
    const skipRoomCount
      = sortFilters.housingTypesId.includes(2)
        || sortFilters.housingTypesId.includes(6)
        || sortFilters.housingTypesId.includes(8)
    if (skipRoomCount)
      return true
    const manualData = listing.manualListingData
    if (!manualData)
      return true
    if (!manualData.roomCount)
      return true
    return manualData.roomCount >= sortFilters.minRoomCount
  }

  private static applyPriceFilter(
    listing: ListingWithAllRelations,
    bookingInfo: BookingInfoDTO,
    sortFilters: FiltersDTO,
    priceUtils: PriceUtils
  ) {
    const priceFrom = sortFilters.priceFrom ?? 0
    const priceTo = sortFilters.priceTo ?? 0
    const hasPriceFilter = priceFrom > 0 || priceTo > 0
    const hasDates = this.hasDates(bookingInfo)

    if (!hasPriceFilter) {
      if (!hasDates) {
        listing.calculatedPrices = null
        return true
      }
      const { priceData } = this.calculatePrices(listing, bookingInfo, priceUtils)
      listing.calculatedPrices = priceData
      return true
    }

    if (!hasDates) {
      return this.isWithinPriceRange(this.getListingMinPrice(listing), sortFilters)
    }

    const { calculatedPrice, priceData } = this.calculatePrices(listing, bookingInfo, priceUtils)
    const safePrice = calculatedPrice ?? this.getListingMinPrice(listing)

    if (!this.isWithinPriceRange(safePrice, sortFilters))
      return false

    listing.calculatedPrices = priceData
    return true
  }

  private static hasDates(bookingInfo: BookingInfoDTO) {
    return Boolean(bookingInfo.checkIn && bookingInfo.checkOut)
  }

  private static isWithinPriceRange(price: number, sortFilters: FiltersDTO) {
    const priceFrom = sortFilters.priceFrom ?? 0
    const priceTo = sortFilters.priceTo ?? 0
    if (priceFrom > 0 && price < priceFrom)
      return false
    if (priceTo > 0 && price > priceTo)
      return false
    return true
  }

  public static calculatePrices(
    listing: ListingWithAllRelations,
    bookingInfo: BookingInfoDTO,
    priceUtils: PriceUtils
  ): { calculatedPrice: number | null, priceData: CatalogCalculatedPrices | null } {
    const listingMinPrice = this.getListingMinPrice(listing)
    if (listing.manualListingData) {
      return this.calculateManualPrices(
        listing.manualListingData,
        listingMinPrice,
        bookingInfo,
        priceUtils
      )
    }
    if (listing.aleanListingData) {
      return this.calculateAleanPrices(
        listing.aleanListingData,
        listingMinPrice,
        bookingInfo,
        priceUtils
      )
    }
    return { calculatedPrice: listingMinPrice, priceData: null }
  }

  private static calculateManualPrices(
    manualData: ManualListingData,
    listingMinPrice: number,
    bookingInfo: BookingInfoDTO,
    priceUtils: PriceUtils
  ): { calculatedPrice: number | null, priceData: CatalogCalculatedPrices | null } {
    if (manualData.rooms.length > 0) {
      const minPriceRoom = this.findMinPriceRoom(manualData.rooms)
      const roomMinPrice = minPriceRoom?.minPrice ?? listingMinPrice
      const priceData = priceUtils.calculateManualPrices(
        minPriceRoom?.pricePeriods ?? [],
        roomMinPrice,
        bookingInfo.checkIn,
        bookingInfo.checkOut
      )
      return { calculatedPrice: priceData?.dailyPrice ?? roomMinPrice, priceData }
    }

    const priceData = priceUtils.calculateManualPrices(
      manualData.pricePeriods ?? [],
      listingMinPrice,
      bookingInfo.checkIn,
      bookingInfo.checkOut
    )
    return { calculatedPrice: priceData?.dailyPrice ?? listingMinPrice, priceData }
  }

  public static calculateAleanPrices(
    aleanData: AleanListingData,
    listingMinPrice: number,
    bookingInfo: BookingInfoDTO,
    priceUtils: PriceUtils
  ): { calculatedPrice: number | null, priceData: CatalogCalculatedPrices | null } {
    if (!bookingInfo.checkIn || !bookingInfo.checkOut) {
      return { calculatedPrice: listingMinPrice, priceData: null }
    }

    const checkIn = this.toDate(bookingInfo.checkIn)
    const checkOut = this.toDate(bookingInfo.checkOut)

    const categories = aleanData.RoomCategoryList ?? []
    const candidates = categories.filter(category =>
      this.hasAleanPeriodOverlap(category.pricePeriods, checkIn, checkOut)
    )
    const hasPricePeriods = candidates.length > 0

    let bestPriceData: CatalogCalculatedPrices | null = null

    for (const category of candidates) {
      const priceData = priceUtils.calculateAleanPrices(
        category.pricePeriods ?? [],
        category.minPrice ?? listingMinPrice,
        checkIn,
        checkOut
      )
      if (!priceData)
        continue
      if (!bestPriceData || priceData.dailyPrice < bestPriceData.dailyPrice) {
        bestPriceData = priceData
      }
    }

    if (!bestPriceData) {
      const dayInMilliseconds = 24 * 60 * 60 * 1000
      const nightsCount = Math.max(
        0,
        Math.ceil((checkOut.getTime() - checkIn.getTime()) / dayInMilliseconds)
      )

      const priceData: CatalogCalculatedPrices = {
        dailyPrice: listingMinPrice,
        totalPrice: listingMinPrice * nightsCount,
        nightsCount,
        hasPricePeriods
      }

      return { calculatedPrice: priceData.dailyPrice, priceData }
    }

    return {
      calculatedPrice: bestPriceData.dailyPrice,
      priceData: { ...bestPriceData, hasPricePeriods }
    }
  }

  private static getListingMinPrice(listing: ListingWithAllRelations) {
    return listing.minPrice ?? 0
  }

  private static findMinPriceRoom(rooms: ManualRoom[]): ManualRoom | null {
    let minPriceRoom: ManualRoom | null = null
    let minRoomPrice = Number.POSITIVE_INFINITY

    for (const room of rooms) {
      if (room.minPrice !== null && room.minPrice < minRoomPrice) {
        minRoomPrice = room.minPrice
        minPriceRoom = room
      }
    }

    return minPriceRoom
  }

  private static hasAleanPeriodOverlap(
    periods: AleanRoomCategory['pricePeriods'],
    checkIn: Date,
    checkOut: Date
  ) {
    return periods.some((period) => {
      const periodStart = new Date(period.startDate).getTime()
      const periodEnd = new Date(period.endDate).getTime()
      const rangeStart = checkIn.getTime()
      const rangeEnd = checkOut.getTime()
      return periodStart < rangeEnd && periodEnd > rangeStart
    })
  }

  private static toDate(value: Date | string | number) {
    return value instanceof Date
      ? value
      : new Date(value)
  }
}
