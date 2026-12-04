import type { CatalogHotel, MatchableTour } from '../hotel/match'
import { mkdir, writeFile } from 'node:fs/promises'

import { dirname, join } from 'node:path'
import { prisma } from '#server/db/prisma'
import {

  isAbkhaziaCountry,

  matchTour
} from '../hotel/match'
import { AleanRestService } from '../rest'

const HOTELS_PER_CITY = 2
const MAX_DEPART_CITIES = 5
const TOUR_COUNT = 200
const DATE_FROM = '10.01.2027'
const DATE_TO = '12.01.2027'
const NIGHTS_MIN = 7
const NIGHTS_MAX = 10
const PREFERRED_DEPART_CITIES = [
  'москва',
  'санкт-петербург',
  'сочи',
  'краснодар',
  'минеральные воды'
]

function median(values: number[]) {
  if (values.length === 0) {
    return null
  }

  const sorted = [...values].sort((left, right) => left - right)
  const middle = Math.floor(sorted.length / 2)

  if (sorted.length % 2 === 0) {
    return ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2
  }

  return sorted[middle] ?? null
}

function preferDepartCities<T extends { name: string }>(cities: T[]) {
  const ranked = [...cities].sort((left, right) => {
    const leftRank = PREFERRED_DEPART_CITIES.findIndex(name => left.name.toLowerCase().includes(name))
    const rightRank = PREFERRED_DEPART_CITIES.findIndex(name => right.name.toLowerCase().includes(name))
    const leftScore = leftRank === -1
      ? PREFERRED_DEPART_CITIES.length
      : leftRank
    const rightScore = rightRank === -1
      ? PREFERRED_DEPART_CITIES.length
      : rightRank

    if (leftScore !== rightScore) {
      return leftScore - rightScore
    }

    return left.name.localeCompare(right.name, 'ru')
  })

  return ranked.slice(0, MAX_DEPART_CITIES)
}

async function loadListings() {
  return prisma.listing.findMany({
    where: {
      sourceType: 'ALEAN',
      aleanListingData: { isNot: null }
    },
    orderBy: { id: 'asc' },
    include: {
      city: true,
      aleanListingData: {
        include: {
          RoomCategoryList: {
            include: { pricePeriods: true }
          },
          MealList: true
        }
      }
    }
  })
}

function sampleListings(listings: Awaited<ReturnType<typeof loadListings>>, hotelCidsWithTours: Set<string>) {
  const byCity = new Map<number, typeof listings>()

  for (const listing of listings) {
    const bucket = byCity.get(listing.cityId) ?? []
    bucket.push(listing)
    byCity.set(listing.cityId, bucket)
  }

  return [
    ...byCity.values()
  ].flatMap(bucket =>
    [...bucket]
      .sort((left, right) => {
        const leftRank = hotelCidsWithTours.has(left.aleanListingData?.CID ?? '')
          ? 0
          : 1
        const rightRank = hotelCidsWithTours.has(right.aleanListingData?.CID ?? '')
          ? 0
          : 1
        return leftRank - rightRank || left.id - right.id
      })
      .slice(0, HOTELS_PER_CITY)
  )
}

function toCatalogHotel(listing: Awaited<ReturnType<typeof loadListings>>[number]): CatalogHotel | null {
  const data = listing.aleanListingData

  if (!data) {
    return null
  }

  return {
    listingId: listing.id,
    cid: data.CID,
    title: listing.title,
    minPrice: listing.minPrice,
    rooms: data.RoomCategoryList.filter(room => !room.Inactive).map(room => ({
      id: room.id,
      roomTypeName: room.RoomTypeName,
      roomTypeShortName: room.RoomTypeShortName,
      roomCategoryName: room.RoomCategoryName,
      roomCategoryShortName: room.RoomCategoryShortName,
      pricePeriods: room.pricePeriods.map(period => ({
        startDate: period.startDate,
        endDate: period.endDate,
        price: period.price
      }))
    })),
    meals: data.MealList.map(meal => ({
      system: meal.System,
      kind: meal.Kind
    }))
  }
}

async function main() {
  const departCities = await prisma.aleanDepartCity.findMany({
    include: { countries: true },
    orderBy: { name: 'asc' }
  })

  if (departCities.length === 0) {
    throw new Error('Справочник городов вылета пуст. Сначала запустите npm run sync:depart-cities')
  }

  const toAbkhazia = departCities.filter(city => city.countries.some(country => country.direction === 'TO' && isAbkhaziaCountry(country)))
  const selectedCities = preferDepartCities(toAbkhazia)
  const abkhaziaCountry = toAbkhazia
    .flatMap(city => city.countries)
    .find(country => country.direction === 'TO' && isAbkhaziaCountry(country))

  if (!abkhaziaCountry || selectedCities.length === 0) {
    throw new Error('В справочнике нет городов вылета в Абхазию')
  }

  const service = new AleanRestService()
  const discoveryCity = selectedCities[0]

  if (!discoveryCity) {
    throw new Error('Не выбран город вылета для пробного поиска')
  }

  const discovered = await service.getTours({
    count: TOUR_COUNT,
    countryCID: abkhaziaCountry.countryCid,
    departCityCID: discoveryCity.cid,
    dateFrom: DATE_FROM,
    dateTo: DATE_TO,
    adults: 2,
    kids: 0,
    nightsMin: NIGHTS_MIN,
    nightsMax: NIGHTS_MAX,
    currencyCode: 'RUB',
    ticketsIncluded: 1
  })
  const discoveredHotelCids = new Set(discovered.tours.map(tour => tour.hotelCid))
  const sample = sampleListings(await loadListings(), discoveredHotelCids).flatMap((listing) => {
    const hotel = toCatalogHotel(listing)
    return hotel
      ? [
          { listing, hotel }
        ]
      : []
  })
  const hotelsByCid = new Map(sample.map(item => [item.hotel.cid, item.hotel]))
  const hotelCids = sample.map(item => item.hotel.cid).join(',')
  const searches: Array<{
    departCityCid: string
    departCityName: string
    tourCount: number
    error: string | null
  }> = []
  const matches: Array<{
    departCityCid: string
    hotelCid: string
    roomTypeName: string | null
    mealCode: string | null
    roomMatch: string
    mealMatch: string
    hotelFound: boolean
    nightlyDiff: number | null
  }> = []
  const hotelsWithTours = new Set<string>()
  const unknownMealCodes = new Set<string>()
  const bookingGaps = new Set<string>()
  const nightlyDiffs: number[] = []
  let possibleTruncation = false

  for (const city of selectedCities) {
    try {
      const result = await service.getTours({
        count: TOUR_COUNT,
        countryCID: abkhaziaCountry.countryCid,
        departCityCID: city.cid,
        dateFrom: DATE_FROM,
        dateTo: DATE_TO,
        adults: 2,
        kids: 0,
        nightsMin: NIGHTS_MIN,
        nightsMax: NIGHTS_MAX,
        hotelCIDs: hotelCids,
        currencyCode: 'RUB',
        ticketsIncluded: 1,
        getLine: 1
      })

      if (result.tours.length >= TOUR_COUNT) {
        possibleTruncation = true
      }

      searches.push({
        departCityCid: city.cid,
        departCityName: city.name,
        tourCount: result.tours.length,
        error: null
      })

      for (const tour of result.tours) {
        const matchable: MatchableTour = {
          ...tour,
          departCityCid: city.cid
        }
        const match = matchTour(matchable, hotelsByCid)

        if (match.hotelFound) {
          hotelsWithTours.add(tour.hotelCid)
        }

        if (match.mealMatch === 'unknown' && tour.mealCode) {
          unknownMealCodes.add(tour.mealCode)
        }

        for (const field of match.presentBookingGaps) {
          bookingGaps.add(field)
        }

        if (match.nightlyDiff !== null) {
          nightlyDiffs.push(match.nightlyDiff)
        }

        matches.push({
          departCityCid: city.cid,
          hotelCid: tour.hotelCid,
          roomTypeName: tour.roomTypeName,
          mealCode: tour.mealCode,
          roomMatch: match.roomMatch,
          mealMatch: match.mealMatch,
          hotelFound: match.hotelFound,
          nightlyDiff: match.nightlyDiff
        })
      }
    } catch (error) {
      searches.push({
        departCityCid: city.cid,
        departCityName: city.name,
        tourCount: 0,
        error: error instanceof Error
          ? error.message
          : String(error)
      })
    }
  }

  const roomCounts = {
    unique: matches.filter(match => match.roomMatch === 'unique').length,
    ambiguous: matches.filter(match => match.roomMatch === 'ambiguous').length,
    none: matches.filter(match => match.roomMatch === 'none').length
  }
  const foundTours = matches.filter(match => match.hotelFound)
  const report = {
    generatedAt: new Date().toISOString(),
    search: {
      dateFrom: DATE_FROM,
      dateTo: DATE_TO,
      nightsMin: NIGHTS_MIN,
      nightsMax: NIGHTS_MAX,
      adults: 2,
      kids: 0,
      ticketsIncluded: 1,
      countryCid: abkhaziaCountry.countryCid,
      countryName: abkhaziaCountry.countryName,
      count: TOUR_COUNT,
      possibleTruncation,
      discoveryDepartCity: discoveryCity.name,
      discoveredTours: discovered.tours.length,
      discoveredHotels: discoveredHotelCids.size
    },
    departCities: {
      total: departCities.length,
      toAbkhazia: toAbkhazia.length,
      used: searches
    },
    hotelsSampled: sample.length,
    hotelsWithTours: hotelsWithTours.size,
    tours: matches.length,
    hotelCid: {
      exact: foundTours.length,
      miss: matches.length - foundTours.length
    },
    rooms: roomCounts,
    meals: {
      matched: matches.filter(match => match.mealMatch === 'matched').length,
      unknown: matches.filter(match => match.mealMatch === 'unknown').length,
      missing: matches.filter(match => match.mealMatch === 'missing').length,
      unknownCodes: [...unknownMealCodes]
    },
    price: {
      compared: nightlyDiffs.length,
      medianAbsDiff: median(nightlyDiffs.map(diff => Math.abs(diff))),
      medianDiff: median(nightlyDiffs)
    },
    unmappedBookingFields: [...bookingGaps],
    examples: matches.slice(0, 12)
  }

  const reportPath = join(process.cwd(), 'reports', 'tour-match.json')
  await mkdir(dirname(reportPath), { recursive: true })
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`)

  console.log(
    [
      `Города вылета: ${report.departCities.total}, в Абхазию: ${report.departCities.toAbkhazia}, в прогоне: ${searches.length}`,
      `Отели выборки: ${report.hotelsSampled}, с турами: ${report.hotelsWithTours}`,
      `Туры: ${report.tours}, CID совпал: ${report.hotelCid.exact}, не совпал: ${report.hotelCid.miss}`,
      `Номера unique/ambiguous/none: ${roomCounts.unique}/${roomCounts.ambiguous}/${roomCounts.none}`,
      `Питание matched/unknown/missing: ${report.meals.matched}/${report.meals.unknown}/${report.meals.missing}`,
      `Сравнение цены ночи: ${report.price.compared}, медиана |разницы|: ${report.price.medianAbsDiff ?? 'нет'}`,
      `Поля без места в Booking: ${report.unmappedBookingFields.join(', ') || 'нет'}`,
      `Отчёт: ${reportPath}`
    ].join('\n')
  )

  return report
}
