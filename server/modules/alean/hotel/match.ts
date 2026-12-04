export interface CatalogPricePeriod {
  startDate: Date
  endDate: Date
  price: number
}

export interface CatalogRoom {
  id: number
  roomTypeName: string | null
  roomTypeShortName: string
  roomCategoryName: string | null
  roomCategoryShortName: string
  pricePeriods: CatalogPricePeriod[]
}

export interface CatalogMeal {
  system: string | null
  kind: string | null
}

export interface CatalogHotel {
  listingId: number
  cid: string
  title: string
  minPrice: number | null
  rooms: CatalogRoom[]
  meals: CatalogMeal[]
}

export interface MatchableTour {
  hotelCid: string
  roomTypeName: string | null
  htPlaceName: string | null
  mealCode: string | null
  price: number | null
  hotelPrice: number | null
  nights: number | null
  checkInDate: string | null
  offerId: string | null
  searchToken: string | null
  line: string | null
  tline: string | null
  trline: string | null
  finder: string | null
  departCityCid: string | null
  ticketsIncluded: number | null
  hasEconomTicketsDpt: number | null
  hasEconomTicketsRtn: number | null
  hasBusinessTicketsDpt: number | null
  hasBusinessTicketsRtn: number | null
}

export type RoomMatch = 'unique' | 'ambiguous' | 'none'
export type MealMatch = 'matched' | 'unknown' | 'missing'

export interface TourMatch {
  hotelFound: boolean
  listingId: number | null
  roomMatch: RoomMatch
  matchedRoomIds: number[]
  mealMatch: MealMatch
  nightlyHotelPrice: number | null
  catalogNightlyPrice: number | null
  nightlyDiff: number | null
  presentBookingGaps: string[]
}

const MEAL_ALIASES: Record<string, string[]> = {
  ro: ['без питания'],
  bb: ['завтрак'],
  hb: ['2-разовое', 'завтрак+ужин', 'завтрак+обед'],
  hbai: ['2-разовое'],
  fb: ['3-разовое'],
  ai: ['все включено'],
  uai: ['ультра все включено']
}

export const BOOKING_GAP_FIELDS = [
  'offerId',
  'searchToken',
  'line',
  'tline',
  'trline',
  'finder',
  'departCityCid',
  'ticketsIncluded',
  'hasEconomTicketsDpt',
  'hasEconomTicketsRtn',
  'hasBusinessTicketsDpt',
  'hasBusinessTicketsRtn'
] as const

function normalizeName(value: string) {
  return value
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[«»"']/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function roomNames(room: CatalogRoom) {
  return [
    room.roomTypeName,
    room.roomTypeShortName,
    room.roomCategoryName,
    room.roomCategoryShortName
  ].flatMap(
    name => (name?.trim()
      ? [
          normalizeName(name)
        ]
      : [])
  )
}

function matchRooms(roomTypeName: string | null, rooms: CatalogRoom[]): { match: RoomMatch, ids: number[] } {
  if (!roomTypeName?.trim()) {
    return { match: 'none', ids: [] }
  }

  const target = normalizeName(roomTypeName)
  const exact = rooms.filter(room => roomNames(room).includes(target))
  const chosen
    = exact.length > 0
      ? exact
      : rooms.filter(room =>
          roomNames(room).some(
            name => name.length >= 4 && (target.includes(name) || name.includes(target))
          )
        )

  const ids = [
    ...new Set(chosen.map(room => room.id))
  ]

  if (ids.length === 1) {
    return { match: 'unique', ids }
  }

  if (ids.length > 1) {
    return { match: 'ambiguous', ids }
  }

  return { match: 'none', ids: [] }
}

function matchMeal(mealCode: string | null, meals: CatalogMeal[]): MealMatch {
  if (!mealCode?.trim()) {
    return 'missing'
  }

  const code = normalizeName(mealCode)
  const systems = meals.flatMap(meal =>
    [meal.system, meal.kind].flatMap(value => (value?.trim()
      ? [
          normalizeName(value)
        ]
      : []))
  )
  const aliases = MEAL_ALIASES[code] ?? [code]

  const matched = systems.some(system =>
    aliases.some(alias => system.includes(alias) || alias.includes(system))
  )

  return matched ? 'matched' : 'unknown'
}

export function parseTourDate(value: string): Date | null {
  const dotted = /^(\d{2})\.(\d{2})\.(\d{4})/.exec(value)

  if (dotted) {
    return new Date(Date.UTC(Number(dotted[3]), Number(dotted[2]) - 1, Number(dotted[1])))
  }

  const parsed = new Date(value)

  return Number.isNaN(parsed.getTime())
    ? null
    : parsed
}

function dateKey(date: Date) {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}

function medianNumber(values: number[]) {
  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)

  if (sorted.length % 2 === 0) {
    return ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
  }

  return sorted[middle] ?? null
}

function catalogNightlyPrice(rooms: CatalogRoom[], roomIds: number[], checkIn: Date | null) {
  if (!checkIn) {
    return null
  }

  const selected = roomIds.length > 0
    ? rooms.filter(room => roomIds.includes(room.id))
    : rooms
  const checkInKey = dateKey(checkIn)
  const prices = selected.flatMap(room =>
    room.pricePeriods
      .filter(period => dateKey(period.startDate) <= checkInKey && checkInKey <= dateKey(period.endDate))
      .map(period => period.price)
  )

  return medianNumber(prices)
}

/**
 * Сверка одного предложения GetTours с каталогом.
 * Отель матчится по hotelCID. Номер по названию почти всегда неоднозначен: точный номер даёт только SOAP CID.
 */
export function matchTour(tour: MatchableTour, hotelsByCid: Map<string, CatalogHotel>): TourMatch {
  const hotel = hotelsByCid.get(tour.hotelCid)
  const rooms = matchRooms(tour.roomTypeName, hotel?.rooms ?? [])
  const checkIn = tour.checkInDate
    ? parseTourDate(tour.checkInDate)
    : null
  const nightlyHotelPrice
    = tour.hotelPrice !== null && tour.nights !== null && tour.nights > 0
      ? tour.hotelPrice / tour.nights
      : null
  const catalogNightly
    = hotel && nightlyHotelPrice !== null
      ? catalogNightlyPrice(hotel.rooms, rooms.ids, checkIn)
      : null

  return {
    hotelFound: Boolean(hotel),
    listingId: hotel?.listingId ?? null,
    roomMatch: hotel ? rooms.match : 'none',
    matchedRoomIds: hotel
      ? rooms.ids
      : [],
    mealMatch: hotel
      ? matchMeal(tour.mealCode, hotel.meals)
      : 'missing',
    nightlyHotelPrice,
    catalogNightlyPrice: catalogNightly,
    nightlyDiff:
      nightlyHotelPrice !== null && catalogNightly !== null
        ? nightlyHotelPrice - catalogNightly
        : null,
    presentBookingGaps: BOOKING_GAP_FIELDS.filter((field) => {
      const value = tour[field]
      return value !== null && value !== undefined && value !== ''
    })
  }
}

export function isAbkhaziaCountry(country: { countryCid: string, countryName: string | null }) {
  const cid = country.countryCid.toLowerCase().replace(/'/g, '')

  if (cid === 'abhaziya' || cid === 'abkhazia') {
    return true
  }

  return (country.countryName ?? '').toLowerCase().includes('абхаз')
}
