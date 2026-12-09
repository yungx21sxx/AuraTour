import type { Prisma } from '~~/prisma/generated/client'
import type {
  AdminListingPriceCoverage,
  AdminListingTableItem,
  AdminListingTableResponse,
  ListingSourceType
} from '#shared/types/response/listing.response'
import { prisma } from '#server/db/prisma'
import { aleanPhotoUrl } from '#server/modules/alean/photo-url'
import { searchListingsByTitle } from '#server/modules/listing/titleSearch'
import { hasRequiredScopes, SCOPES } from '#shared/auth/scopes'

const REQUIRED_SCOPES = [SCOPES.ADMIN, SCOPES.MANAGER] as const
const DEFAULT_PAGE = 1
const DEFAULT_PAGE_SIZE = 20
const MAX_PAGE_SIZE = 100
const MIN_SEARCH_LENGTH = 2
const SORT_FIELDS = [
  'code',
  'title',
  'createdAt',
  'city',
  'address',
  'sourceType',
  'housingType',
  'minPrice',
  'manager',
  'owner',
  'catalogPosition',
  'cityPosition',
  'bookings'
] as const

type SortField = (typeof SORT_FIELDS)[number]
type SortOrder = 'asc' | 'desc'

const listingSelect = {
  id: true,
  CID: true,
  title: true,
  createdAt: true,
  address: true,
  sourceType: true,
  score: true,
  catalogPosition: true,
  cityPosition: true,
  minPrice: true,
  city: {
    select: { name: true }
  },
  type: {
    select: { name: true }
  },
  manager: {
    select: { id: true, name: true, surname: true }
  },
  owner: {
    select: { id: true, name: true, surname: true }
  },
  manualListingData: {
    select: {
      photos: {
        orderBy: {
          position: { sort: 'asc', nulls: 'last' }
        },
        take: 1,
        select: { urlMin: true }
      }
    }
  },
  aleanListingData: {
    select: {
      HotelImageList: {
        orderBy: {
          Index: { sort: 'asc', nulls: 'last' }
        },
        take: 1,
        select: { Url: true, localUrl: true }
      }
    }
  },
  _count: {
    select: { bookings: true }
  }
} satisfies Prisma.ListingSelect

type ListingRow = Prisma.ListingGetPayload<{ select: typeof listingSelect }>

function readQueryString(value: unknown) {
  const rawValue = Array.isArray(value)
    ? value[0]
    : value
  return typeof rawValue === 'string'
    ? rawValue.trim()
    : ''
}

function readPositiveInteger(value: unknown, fallback: number) {
  const parsed = Number.parseInt(readQueryString(value), 10)
  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : fallback
}

function readSortField(value: unknown): SortField {
  const sortBy = readQueryString(value)
  return SORT_FIELDS.includes(sortBy as SortField)
    ? (sortBy as SortField)
    : 'createdAt'
}

function readSortOrder(value: unknown): SortOrder {
  return readQueryString(value) === 'asc'
    ? 'asc'
    : 'desc'
}

function readSourceType(value: unknown): ListingSourceType | null {
  const sourceType = readQueryString(value)
  return sourceType === 'MANUAL' || sourceType === 'ALEAN'
    ? sourceType
    : null
}

function readManagerId(value: unknown): number | 'none' | null {
  const managerId = readQueryString(value)
  if (managerId === 'none')
    return 'none'

  const parsed = Number.parseInt(managerId, 10)
  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : null
}

type PricePeriodPresence = 'with' | 'without'

function readPricePeriodPresence(value: unknown): PricePeriodPresence | null {
  const presence = readQueryString(value)
  return presence === 'with' || presence === 'without'
    ? presence
    : null
}

const pricePeriodRelation = {
  OR: [
    {
      manualListingData: {
        pricePeriods: { some: {} }
      }
    },
    {
      manualListingData: {
        rooms: {
          some: {
            pricePeriods: { some: {} }
          }
        }
      }
    },
    {
      aleanListingData: {
        RoomCategoryList: {
          some: {
            pricePeriods: { some: {} }
          }
        }
      }
    }
  ]
} satisfies Prisma.ListingWhereInput

function buildWhere(input: {
  cityId: number
  housingTypeId: number
  sourceType: ListingSourceType | null
  managerId: number | 'none' | null
  pricePeriods: PricePeriodPresence | null
}): Prisma.ListingWhereInput {
  return {
    ...(input.cityId > 0
      ? { cityId: input.cityId }
      : {}),
    ...(input.housingTypeId > 0
      ? { typeId: input.housingTypeId }
      : {}),
    ...(input.sourceType
      ? { sourceType: input.sourceType }
      : {}),
    ...(input.managerId === 'none'
      ? { managerId: null }
      : input.managerId
        ? { managerId: input.managerId }
        : {}),
    ...(input.pricePeriods === 'with'
      ? pricePeriodRelation
      : input.pricePeriods === 'without'
        ? { NOT: pricePeriodRelation }
        : {})
  }
}

function personName(person: { id: number, name: string, surname: string | null } | null) {
  if (!person)
    return null

  return {
    id: person.id,
    name: [person.name, person.surname].filter(Boolean).join(' ')
  }
}

function seasonKey(month: number, day: number) {
  return month * 100 + day
}

async function loadPriceCoverage(listingIds: number[]) {
  const coverage = new Map<number, AdminListingPriceCoverage>()
  if (listingIds.length === 0)
    return coverage

  const [manualPeriods, aleanPeriods] = await Promise.all([
    prisma.pricePeriod.findMany({
      where: {
        OR: [
          {
            listing: {
              listingId: { in: listingIds }
            }
          },
          {
            room: {
              listing: {
                listingId: { in: listingIds }
              }
            }
          }
        ]
      },
      select: {
        startDay: true,
        startMonth: true,
        endDay: true,
        endMonth: true,
        listing: {
          select: { listingId: true }
        },
        room: {
          select: {
            listing: {
              select: { listingId: true }
            }
          }
        }
      }
    }),
    prisma.aleanPricePeriod.findMany({
      where: {
        roomCategory: {
          hotel: {
            listingId: { in: listingIds }
          }
        }
      },
      select: {
        startDate: true,
        endDate: true,
        roomCategory: {
          select: {
            hotel: {
              select: { listingId: true }
            }
          }
        }
      }
    })
  ])

  const seasons = new Map<
    number,
    {
      startKey: number
      endKey: number
      startMonth: number
      startDay: number
      endMonth: number
      endDay: number
    }
  >()

  for (const period of manualPeriods) {
    const listingId = period.listing?.listingId ?? period.room?.listing.listingId
    if (!listingId)
      continue

    const startKey = seasonKey(period.startMonth, period.startDay)
    let endKey = seasonKey(period.endMonth, period.endDay)
    if (endKey < startKey)
      endKey += 1300

    const current = seasons.get(listingId)
    if (!current) {
      seasons.set(listingId, {
        startKey,
        endKey,
        startMonth: period.startMonth,
        startDay: period.startDay,
        endMonth: period.endMonth,
        endDay: period.endDay
      })
      continue
    }

    if (startKey < current.startKey) {
      current.startKey = startKey
      current.startMonth = period.startMonth
      current.startDay = period.startDay
    }

    if (endKey > current.endKey) {
      current.endKey = endKey
      current.endMonth = period.endMonth
      current.endDay = period.endDay
    }
  }

  for (const [listingId, span] of seasons) {
    coverage.set(listingId, {
      kind: 'season',
      startMonth: span.startMonth,
      startDay: span.startDay,
      endMonth: span.endMonth,
      endDay: span.endDay
    })
  }

  const dated = new Map<number, { start: Date, end: Date }>()
  for (const period of aleanPeriods) {
    const listingId = period.roomCategory.hotel.listingId
    const current = dated.get(listingId)
    if (!current) {
      dated.set(listingId, { start: period.startDate, end: period.endDate })
      continue
    }

    if (period.startDate < current.start)
      current.start = period.startDate
    if (period.endDate > current.end)
      current.end = period.endDate
  }

  for (const [listingId, span] of dated) {
    coverage.set(listingId, {
      kind: 'dates',
      start: span.start.toISOString(),
      end: span.end.toISOString()
    })
  }

  return coverage
}

function mapListing(
  listing: ListingRow,
  coverage: AdminListingPriceCoverage | null
): AdminListingTableItem {
  return {
    id: listing.id,
    cid: listing.CID,
    title: listing.title,
    photoUrl: listing.manualListingData?.photos[0]?.urlMin
      ?? (listing.aleanListingData?.HotelImageList[0]
        ? aleanPhotoUrl(listing.aleanListingData.HotelImageList[0])
        : null)
      ?? null,
    createdAt: listing.createdAt.toISOString(),
    city: listing.city.name,
    address: listing.address,
    sourceType: listing.sourceType as ListingSourceType,
    housingType: listing.type.name,
    minPrice: listing.minPrice,
    priceCoverage: coverage,
    bookingsCount: listing._count.bookings,
    manager: personName(listing.manager),
    owner: personName(listing.owner),
    score: listing.score,
    catalogPosition: listing.catalogPosition,
    cityPosition: listing.cityPosition
  }
}

function sortValue(listing: ListingRow, sortBy: SortField) {
  switch (sortBy) {
    case 'title':
      return listing.title
    case 'createdAt':
      return listing.createdAt.getTime()
    case 'city':
      return listing.city.name
    case 'address':
      return listing.address
    case 'sourceType':
      return listing.sourceType
    case 'housingType':
      return listing.type.name
    case 'minPrice':
      return listing.minPrice
    case 'manager':
      return personName(listing.manager)?.name ?? null
    case 'owner':
      return personName(listing.owner)?.name ?? null
    case 'catalogPosition':
      return listing.catalogPosition
    case 'cityPosition':
      return listing.cityPosition
    case 'bookings':
      return listing._count.bookings
    case 'code':
    default:
      return listing.id
  }
}

function compareListings(
  left: ListingRow,
  right: ListingRow,
  sortBy: SortField,
  sortOrder: SortOrder
) {
  const direction = sortOrder === 'asc'
    ? 1
    : -1
  const leftValue = sortValue(left, sortBy)
  const rightValue = sortValue(right, sortBy)

  if (leftValue == null && rightValue == null)
    return left.id - right.id
  if (leftValue == null)
    return 1
  if (rightValue == null)
    return -1
  if (typeof leftValue === 'number' && typeof rightValue === 'number') {
    return (leftValue - rightValue) * direction || left.id - right.id
  }

  return (
    String(leftValue).localeCompare(String(rightValue), 'ru', { sensitivity: 'base' })
    * direction || left.id - right.id
  )
}

function prismaOrderBy(
  sortBy: SortField,
  sortOrder: SortOrder
): Prisma.ListingOrderByWithRelationInput {
  switch (sortBy) {
    case 'title':
      return { title: sortOrder }
    case 'createdAt':
      return { createdAt: sortOrder }
    case 'city':
      return {
        city: { name: sortOrder }
      }
    case 'address':
      return { address: sortOrder }
    case 'sourceType':
      return { sourceType: sortOrder }
    case 'housingType':
      return {
        type: { name: sortOrder }
      }
    case 'minPrice':
      return { minPrice: sortOrder }
    case 'manager':
      return {
        manager: { name: sortOrder }
      }
    case 'owner':
      return {
        owner: { name: sortOrder }
      }
    case 'catalogPosition':
      return {
        catalogPosition: { sort: sortOrder, nulls: 'last' }
      }
    case 'cityPosition':
      return {
        cityPosition: { sort: sortOrder, nulls: 'last' }
      }
    case 'bookings':
      return {
        bookings: { _count: sortOrder }
      }
    case 'code':
    default:
      return { id: sortOrder }
  }
}

export default defineEventHandler(async (event): Promise<AdminListingTableResponse> => {
  const actor = event.context.user

  if (!actor) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized: User not found' })
  }

  if (!hasRequiredScopes(REQUIRED_SCOPES, actor)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden: Access is denied' })
  }

  const query = getQuery(event)
  const page = readPositiveInteger(query.page, DEFAULT_PAGE)
  const pageSize = Math.min(readPositiveInteger(query.pageSize, DEFAULT_PAGE_SIZE), MAX_PAGE_SIZE)
  const sortBy = readSortField(query.sortBy)
  const sortOrder = readSortOrder(query.sortOrder)
  const search = readQueryString(query.q)
  const where = buildWhere({
    cityId: readPositiveInteger(query.cityId, 0),
    housingTypeId: readPositiveInteger(query.housingTypeId, 0),
    sourceType: readSourceType(query.sourceType),
    managerId: readManagerId(query.managerId),
    pricePeriods: readPricePeriodPresence(query.pricePeriods)
  })

  const pageListings = async (rows: ListingRow[]) => {
    const coverage = await loadPriceCoverage(rows.map(listing => listing.id))
    return rows.map(listing => mapListing(listing, coverage.get(listing.id) ?? null))
  }

  if (search.length >= MIN_SEARCH_LENGTH) {
    const listings = await prisma.listing.findMany({ where, select: listingSelect })
    const matched = searchListingsByTitle(listings, search).sort((left, right) =>
      compareListings(left, right, sortBy, sortOrder)
    )
    const start = (page - 1) * pageSize

    return {
      listings: await pageListings(matched.slice(start, start + pageSize)),
      totalCount: matched.length,
      page,
      pageSize
    }
  }

  const [listings, totalCount] = await prisma.$transaction([
    prisma.listing.findMany({
      where,
      select: listingSelect,
      orderBy: prismaOrderBy(sortBy, sortOrder),
      skip: (page - 1) * pageSize,
      take: pageSize
    }),
    prisma.listing.count({ where })
  ])

  return {
    listings: await pageListings(listings),
    totalCount,
    page,
    pageSize
  }
})
