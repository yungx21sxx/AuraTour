import type { Prisma } from '~~/prisma/generated/client'
import type {
  ListingPositionNeighbor,
  ListingPositionResponse
} from '#shared/types/response/listing-position.response'
import { prisma } from '#server/db/prisma'
import { CacheUtils } from '#server/utils/cache.utils'

export type PositionScope = 'catalog' | 'city'
type ListingDb = Prisma.TransactionClient

interface RankedListing {
  id: number
  title: string
  position: number | null
}

function sortByPosition(listings: RankedListing[]) {
  return [...listings].sort((left, right) => {
    if (left.position == null && right.position == null)
      return left.id - right.id
    if (left.position == null)
      return 1
    if (right.position == null)
      return -1
    return left.position - right.position || left.id - right.id
  })
}

function validatePosition(position: number, totalListings: number) {
  if (!Number.isInteger(position) || position < 1 || position > totalListings) {
    throw createError({
      statusCode: 400,
      statusMessage: `Позиция должна быть целым числом от 1 до ${totalListings}`
    })
  }
}

function mapNeighbor(listing: RankedListing, position: number): ListingPositionNeighbor {
  return {
    id: listing.id,
    position,
    title: listing.title
  }
}

function buildPositionPlan(
  listings: RankedListing[],
  listingId: number,
  position: number,
  score: number
) {
  validatePosition(position, listings.length)

  const listing = listings.find(item => item.id === listingId)
  if (!listing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Опубликованный объект не найден'
    })
  }

  const ordered = sortByPosition(listings).filter(item => item.id !== listingId)
  ordered.splice(position - 1, 0, listing)
  const above = ordered
    .slice(Math.max(0, position - 3), position - 1)
    .map((item, index, items) => mapNeighbor(item, position - items.length + index))
  const below = ordered
    .slice(position, position + 2)
    .map((item, index) => mapNeighbor(item, position + index + 1))

  return {
    response: {
      position,
      totalListings: listings.length,
      score,
      neighbors: {
        above,
        below
      }
    } satisfies ListingPositionResponse,
    updates: ordered.map((item, index) => ({
      id: item.id,
      position: index + 1
    }))
  }
}

export async function lockListing(db: ListingDb, listingId: number) {
  await db.$executeRaw`UPDATE "Listing" SET "title" = "title" WHERE "id" = ${listingId}`
}

async function loadScope(db: ListingDb, listingId: number, scope: PositionScope) {
  const listing = await db.listing.findUnique({
    where: { id: listingId },
    select: {
      id: true,
      validated: true,
      cityId: true,
      score: true
    }
  })

  if (!listing?.validated) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Опубликованный объект не найден'
    })
  }

  const rows = await db.listing.findMany({
    where: scope === 'catalog'
      ? { validated: true }
      : {
          validated: true,
          cityId: listing.cityId
        },
    select: {
      id: true,
      title: true,
      catalogPosition: true,
      cityPosition: true
    }
  })

  return {
    score: listing.score,
    listings: rows.map(row => ({
      id: row.id,
      title: row.title,
      position: scope === 'catalog'
        ? row.catalogPosition
        : row.cityPosition
    }))
  }
}

export function positionUpdates(scope: PositionScope, position: number) {
  return scope === 'catalog'
    ? { catalogPosition: position }
    : { cityPosition: position }
}

async function writeChangedPositions(
  db: ListingDb,
  scope: PositionScope,
  listings: RankedListing[],
  updates: Array<{ id: number, position: number }>
) {
  const currentById = new Map(listings.map(item => [item.id, item.position]))

  for (const update of updates) {
    if (currentById.get(update.id) === update.position)
      continue

    await db.listing.update({
      where: { id: update.id },
      data: positionUpdates(scope, update.position)
    })
  }
}

function currentPosition(listings: RankedListing[], listingId: number) {
  const index = sortByPosition(listings).findIndex(item => item.id === listingId)
  if (index === -1) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Опубликованный объект не найден'
    })
  }

  return index + 1
}

export async function previewListingPosition(
  listingId: number,
  requestedPosition: number | undefined,
  scope: PositionScope
) {
  const loaded = await loadScope(prisma as ListingDb, listingId, scope)
  const position = requestedPosition ?? currentPosition(loaded.listings, listingId)
  return buildPositionPlan(loaded.listings, listingId, position, loaded.score).response
}

export async function updateListingPosition(
  listingId: number,
  position: number,
  scope: PositionScope
) {
  const response = await prisma.$transaction(async (transaction) => {
    await lockListing(transaction, listingId)
    const loaded = await loadScope(transaction, listingId, scope)
    const plan = buildPositionPlan(loaded.listings, listingId, position, loaded.score)
    await writeChangedPositions(transaction, scope, loaded.listings, plan.updates)
    return plan.response
  })

  await CacheUtils.updateCache()
  return response
}
