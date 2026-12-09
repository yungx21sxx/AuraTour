import type { Prisma } from '~~/prisma/generated/client'
import type {
  AleanTourCatalogBookingDTO,
  AleanTourFilterProperty,
  AleanTourFiltersRequestDTO,
  AleanTourFiltersResponse,
  AleanTourSortBy
} from '#shared/types/dto/alean-tour-catalog.dto'
import type { FiltersDTO } from '#shared/types/dto/filters.dto'
import type {
  IListingMapResponse,
  ITourCatalogItemResponse,
  ITourCatalogResponse
} from '#shared/types/response/listing.response'
import type { AleanTourOffer, AleanToursResult } from './normalize'
import { prisma } from '#server/db/prisma'
import { aleanPhotoUrl } from '#server/modules/alean/photo-url'
import { getAleanInfrastructureNames, mapDistanceList } from '#server/modules/listing/map'

import { parseLocalDate } from '#shared/booking/stayQuery'
import { AleanRestService } from '../rest'

const COUNTRY_CID = 'abhaziya'
const TOUR_COUNT = 999
const PAGE_SIZE = 10
const CACHE_TTL_MS = 2 * 60 * 60 * 1000
const CACHE_STORAGE = 'alean-tours'

const aleanRest = new AleanRestService()
const pendingLoads = new Map<string, Promise<CachedTourHotel[]>>()

const tourListingInclude = {
  city: {
    select: { name: true }
  },
  type: {
    select: { id: true, name: true, value: true }
  },
  amenities: {
    select: {
      amenity: {
        select: { id: true, name: true, value: true }
      }
    }
  },
  food: {
    select: {
      food: {
        select: { id: true, name: true, value: true }
      }
    }
  },
  infrastructure: {
    select: {
      infrastructure: {
        select: { id: true, name: true, value: true }
      }
    }
  },
  reviews: {
    select: { rating: true }
  },
  aleanListingData: {
    select: {
      HotelName: true,
      InfrastructureObjectList: true,
      HotelImageList: {
        select: { Url: true, localUrl: true, Index: true }
      },
      DistanceList: {
        select: { Name: true, Distance: true }
      }
    }
  }
} satisfies Prisma.ListingInclude

type TourListing = Prisma.ListingGetPayload<{ include: typeof tourListingInclude }>

interface CatalogProperty {
  id: number
  name: string
  value: string
}

interface CachedTourOffer {
  offerId: string | null
  hotelCid: string
  price: number | null
  nights: number | null
  checkInDate: string | null
  checkOutDate: string | null
  roomTypeName: string | null
  mealCode: string | null
  searchToken: string | null
  line: string | null
  tline: string | null
  trline: string | null
  finder: string | null
  departureTownShortName: string | null
}

interface CachedTourHotel {
  listingId: number
  latitude: number
  longitude: number
  packagePrice: number
  catalogPosition: number | null
  createdAt: string
  seaDistance: number | null
  managerId: number | null
  typeId: number
  housingType: CatalogProperty
  amenities: CatalogProperty[]
  foods: CatalogProperty[]
  infrastructureItems: CatalogProperty[]
  card: ITourCatalogItemResponse
  offers: CachedTourOffer[]
}

interface TourCacheRecord {
  storedAt: number
  hotels: CachedTourHotel[]
}

interface CatalogCity {
  id: number
  resortIds: number[]
}

interface ResolvedTourSearch {
  cities: CatalogCity[]
  departCityCid: string
  checkInDay: string
  nights: number
  adults: number
  childrenAges: number[]
}

function formatAleanDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()

  return `${day}.${month}.${year}`
}

function nightsBetween(checkIn: Date, checkOut: Date): number {
  const start = Date.UTC(checkIn.getFullYear(), checkIn.getMonth(), checkIn.getDate())
  const end = Date.UTC(checkOut.getFullYear(), checkOut.getMonth(), checkOut.getDate())

  return Math.round((end - start) / 86_400_000)
}

function cacheKey(cityId: number, search: ResolvedTourSearch): string {
  return [
    'v3',
    `city-${cityId}`,
    search.departCityCid,
    search.checkInDay,
    `n${search.nights}`,
    `a${search.adults}`,
    `k${search.childrenAges.join('-')}`
  ].join('__')
}

function isCacheRecord(value: unknown): value is TourCacheRecord {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const record = value as TourCacheRecord
  if (typeof record.storedAt !== 'number' || !Array.isArray(record.hotels))
    return false

  const hotel = record.hotels[0]
  return hotel == null || 'catalogPosition' in hotel
}

async function readFreshCache(key: string): Promise<CachedTourHotel[] | null> {
  const stored = await useStorage(CACHE_STORAGE).getItem<unknown>(key)

  if (!isCacheRecord(stored)) {
    return null
  }

  if (Date.now() - stored.storedAt > CACHE_TTL_MS) {
    return null
  }

  return stored.hotels
}

/** Удаляет записи каталога туров старше TTL (и битые ключи без storedAt). */
export async function purgeExpiredAleanTourCache() {
  const storage = useStorage(CACHE_STORAGE)
  const keys = await storage.getKeys()
  const now = Date.now()

  for (const key of keys) {
    const stored = await storage.getItem<unknown>(key)

    if (!isCacheRecord(stored) || now - stored.storedAt > CACHE_TTL_MS) {
      await storage.removeItem(key)
    }
  }
}

function cheapestOffer(offers: AleanTourOffer[]): AleanTourOffer | null {
  let cheapest: AleanTourOffer | null = null

  for (const offer of offers) {
    if (offer.price == null) {
      continue
    }

    if (cheapest?.price == null || offer.price < cheapest.price) {
      cheapest = offer
    }
  }

  return cheapest
}

function toCachedOffer(
  offer: AleanTourOffer,
  departureTownShortName: string | null
): CachedTourOffer {
  return {
    offerId: offer.offerId,
    hotelCid: offer.hotelCid,
    price: offer.price,
    nights: offer.nights,
    checkInDate: offer.checkInDate,
    checkOutDate: offer.checkOutDate,
    roomTypeName: offer.roomTypeName,
    mealCode: offer.mealCode,
    searchToken: offer.searchToken,
    line: offer.line,
    tline: offer.tline,
    trline: offer.trline,
    finder: offer.finder,
    departureTownShortName
  }
}

function toCard(
  listing: TourListing,
  packagePrice: number,
  nightsCount: number,
  mealCode: string | null
): ITourCatalogItemResponse {
  const reviewCount = listing.reviews.length
  const averageRating = listing.averageRating ?? 0
  const images = [
    ...(listing.aleanListingData?.HotelImageList ?? [])
  ].sort(
    (left, right) => (left.Index ?? 0) - (right.Index ?? 0)
  )

  return {
    CID: listing.CID,
    createdAt: listing.createdAt.toISOString(),
    validated: listing.validated,
    avatar: null,
    address: listing.address,
    city: listing.city.name,
    id: listing.id,
    photos: images.map(image => aleanPhotoUrl(image)).slice(0, 6),
    title: listing.aleanListingData?.HotelName || listing.title,
    sourceType: 'ALEAN',
    seaDistance: listing.seaDistance,
    distanceList: mapDistanceList(listing.aleanListingData?.DistanceList),
    reviewCount,
    averageRating,
    minPrice: packagePrice,
    roomCount: null,
    isHotelType: true,
    infrastructure: getAleanInfrastructureNames(listing.aleanListingData?.InfrastructureObjectList),
    packagePrice,
    nightsCount,
    mealCode,
    catalogPosition: listing.catalogPosition,
    cityPosition: listing.cityPosition
  }
}

function toCachedHotel(
  listing: TourListing,
  offers: AleanTourOffer[],
  departureTownShortName: string | null,
  searchNights: number
): CachedTourHotel | null {
  const cheapest = cheapestOffer(offers)

  if (!cheapest || cheapest.price == null || !listing.type) {
    return null
  }

  const packageNights = cheapest.nights && cheapest.nights > 0
    ? cheapest.nights
    : searchNights
  const amenities = listing.amenities.map(item => item.amenity)
  const foods = listing.food.map(item => item.food)
  const infrastructureItems = listing.infrastructure.map(item => item.infrastructure)

  return {
    listingId: listing.id,
    latitude: listing.latitude,
    longitude: listing.longitude,
    packagePrice: cheapest.price,
    catalogPosition: listing.catalogPosition,
    createdAt: listing.createdAt.toISOString(),
    seaDistance: listing.seaDistance,
    managerId: listing.managerId,
    typeId: listing.typeId,
    housingType: listing.type,
    amenities,
    foods,
    infrastructureItems,
    offers: offers.map(offer => toCachedOffer(offer, departureTownShortName)),
    card: toCard(listing, cheapest.price, packageNights, cheapest.mealCode)
  }
}

async function requestTours(
  search: ResolvedTourSearch,
  resortIds: number[]
): Promise<AleanToursResult> {
  try {
    return await aleanRest.getTours({
      count: TOUR_COUNT,
      countryCID: COUNTRY_CID,
      departCityCID: search.departCityCid,
      dateFrom: search.checkInDay,
      dateTo: search.checkInDay,
      adults: search.adults,
      kids: search.childrenAges.length,
      kidsAges: search.childrenAges.length > 0
        ? search.childrenAges.join(',')
        : undefined,
      nightsMin: search.nights,
      nightsMax: search.nights,
      resorts: resortIds.join(','),
      currencyCode: 'RUB',
      ticketsIncluded: 1,
      getLine: 1
    })
  } catch (error) {
    console.error('GetTours failed', error)
    throw createError({
      statusCode: 502,
      statusMessage: 'Не удалось получить туры Алеан'
    })
  }
}

async function fetchCityHotels(
  city: CatalogCity,
  search: ResolvedTourSearch
): Promise<CachedTourHotel[]> {
  const result = await requestTours(search, city.resortIds)
  const offersByHotel = new Map<string, AleanTourOffer[]>()

  for (const tour of result.tours) {
    const bucket = offersByHotel.get(tour.hotelCid) ?? []
    bucket.push(tour)
    offersByHotel.set(tour.hotelCid, bucket)
  }

  const hotelCids = [
    ...offersByHotel.keys()
  ]

  if (hotelCids.length === 0) {
    return []
  }

  const listings = await prisma.listing.findMany({
    where: {
      sourceType: 'ALEAN',
      validated: true,
      cityId: city.id,
      CID: { in: hotelCids },
      aleanListingData: { isNot: null }
    },
    include: tourListingInclude,
    orderBy: { id: 'asc' }
  })

  return listings.flatMap((listing) => {
    if (!listing.CID) {
      return []
    }

    const offers = offersByHotel.get(listing.CID)

    if (!offers) {
      return []
    }

    const hotel = toCachedHotel(listing, offers, result.departureTownShortName, search.nights)

    return hotel
      ? [hotel]
      : []
  })
}

async function loadCityHotels(
  city: CatalogCity,
  search: ResolvedTourSearch
): Promise<CachedTourHotel[]> {
  if (city.resortIds.length === 0) {
    return []
  }

  const key = cacheKey(city.id, search)
  const cached = await readFreshCache(key)

  if (cached) {
    return cached
  }

  const pending = pendingLoads.get(key)

  if (pending) {
    return pending
  }

  const load = fetchCityHotels(city, search)
    .then(async (hotels) => {
      const record: TourCacheRecord = {
        storedAt: Date.now(),
        hotels
      }
      await useStorage(CACHE_STORAGE).setItem(key, record)
      return hotels
    })
    .finally(() => {
      pendingLoads.delete(key)
    })

  pendingLoads.set(key, load)

  return load
}

function mergeHotels(groups: CachedTourHotel[][]): CachedTourHotel[] {
  const byListing = new Map<number, CachedTourHotel>()

  for (const hotels of groups) {
    for (const hotel of hotels) {
      const current = byListing.get(hotel.listingId)

      if (!current || hotel.packagePrice < current.packagePrice) {
        byListing.set(hotel.listingId, hotel)
      }
    }
  }

  return [
    ...byListing.values()
  ]
}

async function resolveDepartCity(departCityCid: string): Promise<string> {
  const departCity = await prisma.aleanDepartCity.findUnique({
    where: { cid: departCityCid },
    include: {
      countries: {
        where: { direction: 'TO', countryCid: COUNTRY_CID },
        select: { id: true }
      }
    }
  })

  if (!departCity || departCity.countries.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Город вылета не летает в Абхазию'
    })
  }

  return departCity.cid
}

async function resolveCities(
  citySlug: string | null,
  cityId: number | null
): Promise<CatalogCity[]> {
  if (citySlug) {
    const city = await prisma.city.findUnique({
      where: { slug: citySlug },
      include: {
        aleanResorts: {
          select: { resortId: true }
        }
      }
    })

    if (!city) {
      throw createError({ statusCode: 400, statusMessage: 'Город каталога не найден' })
    }

    return [
      {
        id: city.id,
        resortIds: city.aleanResorts.map(resort => resort.resortId)
      }
    ]
  }

  if (cityId != null) {
    const city = await prisma.city.findUnique({
      where: { id: cityId },
      include: {
        aleanResorts: {
          select: { resortId: true }
        }
      }
    })

    if (!city) {
      throw createError({ statusCode: 400, statusMessage: 'Город каталога не найден' })
    }

    return [
      {
        id: city.id,
        resortIds: city.aleanResorts.map(resort => resort.resortId)
      }
    ]
  }

  const cities = await prisma.city.findMany({
    where: {
      aleanResorts: { some: {} }
    },
    include: {
      aleanResorts: {
        select: { resortId: true }
      }
    },
    orderBy: { id: 'asc' }
  })

  return cities.map(city => ({
    id: city.id,
    resortIds: city.aleanResorts.map(resort => resort.resortId)
  }))
}

async function resolveTourSearch(input: {
  citySlug: string | null
  cityId: number | null
  checkIn: string
  checkOut: string
  departCityCid: string
  adults: number
  childrenAges: number[]
}): Promise<ResolvedTourSearch> {
  const checkIn = parseLocalDate(input.checkIn)
  const checkOut = parseLocalDate(input.checkOut)

  if (!checkIn || !checkOut) {
    throw createError({ statusCode: 400, statusMessage: 'Укажите даты заезда и выезда' })
  }

  const nights = nightsBetween(checkIn, checkOut)

  if (nights < 1) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Дата заезда должна быть раньше даты выезда'
    })
  }

  if (input.adults < 1 || input.childrenAges.some(age => !Number.isInteger(age) || age < 0)) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректный состав гостей' })
  }

  const [departCityCid, cities] = await Promise.all([
    resolveDepartCity(input.departCityCid),
    resolveCities(input.citySlug, input.cityId)
  ])

  return {
    cities,
    departCityCid,
    checkInDay: formatAleanDate(checkIn),
    nights,
    adults: input.adults,
    childrenAges: [...input.childrenAges].sort((left, right) => left - right)
  }
}

async function loadTourHotels(search: ResolvedTourSearch): Promise<CachedTourHotel[]> {
  const groups = await Promise.all(search.cities.map(city => loadCityHotels(city, search)))

  return mergeHotels(groups)
}

function hasEveryId(items: CatalogProperty[], ids: number[]): boolean {
  if (ids.length === 0) {
    return true
  }

  const present = new Set(items.map(item => item.id))

  return ids.every(id => present.has(id))
}

function matchesFilters(
  hotel: CachedTourHotel,
  filters: FiltersDTO,
  managerId: number | null
): boolean {
  if (managerId && hotel.managerId !== managerId) {
    return false
  }

  if (filters.listingTypes.length > 0 && !filters.listingTypes.includes('ALEAN')) {
    return false
  }

  if (filters.housingTypesId.length > 0 && !filters.housingTypesId.includes(hotel.typeId)) {
    return false
  }

  if (!hasEveryId(hotel.amenities, filters.amenitiesId)) {
    return false
  }

  if (!hasEveryId(hotel.foods, filters.foodsId)) {
    return false
  }

  if (!hasEveryId(hotel.infrastructureItems, filters.infrastructureId)) {
    return false
  }

  const priceFrom = filters.priceFrom ?? 0
  const priceTo = filters.priceTo ?? 0

  if (priceFrom > 0 && hotel.packagePrice < priceFrom) {
    return false
  }

  if (priceTo > 0 && hotel.packagePrice > priceTo) {
    return false
  }

  // Число комнат не отсекает эти отели: у Алеан нет ручной карточки, как в поиске жилья.
  return true
}

function compareHotels(
  sortBy: AleanTourSortBy,
  left: CachedTourHotel,
  right: CachedTourHotel
): number {
  switch (sortBy) {
    case 'increase':
      return left.packagePrice - right.packagePrice
    case 'decrease':
      return right.packagePrice - left.packagePrice
    case 'early':
      return left.createdAt < right.createdAt
        ? -1
        : 1
    case 'last':
      return left.createdAt > right.createdAt
        ? -1
        : 1
    case 'sea-distance':
      return (left.seaDistance || 0) - (right.seaDistance || 0)
    case 'popularity': {
      if (left.catalogPosition == null && right.catalogPosition == null)
        return left.listingId - right.listingId
      if (left.catalogPosition == null)
        return 1
      if (right.catalogPosition == null)
        return -1
      return left.catalogPosition - right.catalogPosition || left.listingId - right.listingId
    }
    default:
      return 0
  }
}

function countProperties(
  hotels: CachedTourHotel[],
  pick: (hotel: CachedTourHotel) => CatalogProperty[]
): AleanTourFilterProperty[] {
  const counts = new Map<number, AleanTourFilterProperty>()

  for (const hotel of hotels) {
    for (const item of pick(hotel)) {
      const current = counts.get(item.id)

      if (current) {
        current.count += 1
      } else {
        counts.set(item.id, { ...item, count: 1 })
      }
    }
  }

  return [
    ...counts.values()
  ].sort((left, right) => right.count - left.count)
}

function packagePriceBounds(hotels: CachedTourHotel[]): {
  priceFrom: number | null
  priceTo: number | null
} {
  const prices = hotels.map(hotel => hotel.packagePrice).filter(price => price > 0)

  if (prices.length === 0) {
    return { priceFrom: null, priceTo: null }
  }

  return {
    priceFrom: Math.min(...prices),
    priceTo: Math.max(...prices)
  }
}

export async function searchAleanTourCatalog(
  booking: AleanTourCatalogBookingDTO,
  filters: FiltersDTO,
  sortBy: AleanTourSortBy,
  page: number,
  managerId: number | null
): Promise<ITourCatalogResponse> {
  const search = await resolveTourSearch({ ...booking, cityId: null })
  const hotels = await loadTourHotels(search)
  const matched = hotels.filter(hotel => matchesFilters(hotel, filters, managerId))
  const sorted = [...matched].sort((left, right) => compareHotels(sortBy, left, right))
  const safePage = Number.isFinite(page) && page > 0
    ? Math.trunc(page)
    : 1
  const start = (safePage - 1) * PAGE_SIZE

  return {
    count: sorted.length,
    listings: sorted.slice(start, start + PAGE_SIZE).map(hotel => hotel.card)
  }
}

export async function searchAleanTourMap(
  booking: AleanTourCatalogBookingDTO,
  filters: FiltersDTO,
  sortBy: AleanTourSortBy,
  managerId: number | null
): Promise<IListingMapResponse> {
  const search = await resolveTourSearch({ ...booking, cityId: null })
  const hotels = await loadTourHotels(search)
  const matched = hotels.filter(hotel => matchesFilters(hotel, filters, managerId))
  const sorted = [...matched].sort((left, right) => compareHotels(sortBy, left, right))
  const points = sorted.flatMap((hotel) => {
    if (!Number.isFinite(hotel.latitude) || !Number.isFinite(hotel.longitude)) {
      return []
    }

    return [
      {
        id: hotel.listingId,
        latitude: hotel.latitude,
        longitude: hotel.longitude,
        address: hotel.card.address,
        calculatedPrices: null,
        minPrice: hotel.card.packagePrice,
        isHotelType: true
      }
    ]
  })

  return {
    count: sorted.length,
    points
  }
}

export async function loadAleanTourFilters(
  request: AleanTourFiltersRequestDTO
): Promise<AleanTourFiltersResponse> {
  const search = await resolveTourSearch({
    citySlug: null,
    cityId: request.cityId,
    checkIn: request.checkIn,
    checkOut: request.checkOut,
    departCityCid: request.departCityCid,
    adults: request.adults,
    childrenAges: request.childrenAges
  })
  const hotels = await loadTourHotels(search)

  return {
    ...packagePriceBounds(hotels),
    housingTypes: countProperties(hotels, hotel => [hotel.housingType]),
    amenities: countProperties(hotels, hotel => hotel.amenities),
    foods: countProperties(hotels, hotel => hotel.foods),
    infrastructure: countProperties(hotels, hotel => hotel.infrastructureItems)
  }
}
