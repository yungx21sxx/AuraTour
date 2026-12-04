import type { Prisma } from '~~/prisma/generated/client'
import type { PositionScope } from './position'
import { prisma } from '#server/db/prisma'
import { lockListing, positionUpdates } from './position'

type ListingDb = Prisma.TransactionClient

async function closeGap(
  db: ListingDb,
  scope: PositionScope,
  removedPosition: number | null,
  cityId?: number
) {
  if (removedPosition == null)
    return

  const rows = await db.listing.findMany({
    where: scope === 'catalog'
      ? {
          validated: true,
          catalogPosition: { gt: removedPosition }
        }
      : {
          validated: true,
          cityId,
          cityPosition: { gt: removedPosition }
        },
    select: {
      id: true,
      catalogPosition: true,
      cityPosition: true
    }
  })

  for (const row of rows) {
    const current = scope === 'catalog'
      ? row.catalogPosition
      : row.cityPosition
    if (current == null)
      continue

    await db.listing.update({
      where: { id: row.id },
      data: positionUpdates(scope, current - 1)
    })
  }
}

async function assignEnd(
  db: ListingDb,
  listingId: number,
  scope: PositionScope,
  cityId?: number
) {
  if (scope === 'catalog') {
    const maxCatalog = await db.listing.aggregate({
      where: {
        validated: true,
        catalogPosition: { not: null },
        id: { not: listingId }
      },
      _max: { catalogPosition: true }
    })
    await db.listing.update({
      where: { id: listingId },
      data: { catalogPosition: (maxCatalog._max.catalogPosition ?? 0) + 1 }
    })
    return
  }

  const maxCity = await db.listing.aggregate({
    where: {
      validated: true,
      cityId,
      cityPosition: { not: null },
      id: { not: listingId }
    },
    _max: { cityPosition: true }
  })
  await db.listing.update({
    where: { id: listingId },
    data: { cityPosition: (maxCity._max.cityPosition ?? 0) + 1 }
  })
}

export async function appendListingPositions(listingId: number, db: ListingDb) {
  await lockListing(db, listingId)

  const listing = await db.listing.findUnique({
    where: { id: listingId },
    select: {
      validated: true,
      cityId: true,
      catalogPosition: true,
      cityPosition: true
    }
  })

  if (!listing?.validated)
    return

  if (listing.catalogPosition == null)
    await assignEnd(db, listingId, 'catalog')
  if (listing.cityPosition == null)
    await assignEnd(db, listingId, 'city', listing.cityId)
}

export async function movePublishedCityPosition(
  db: ListingDb,
  listingId: number,
  previousCityId: number
) {
  await lockListing(db, listingId)

  const listing = await db.listing.findUnique({
    where: { id: listingId },
    select: {
      validated: true,
      cityId: true,
      cityPosition: true
    }
  })

  if (!listing?.validated || listing.cityId === previousCityId)
    return

  const removedCityPosition = listing.cityPosition
  await db.listing.update({
    where: { id: listingId },
    data: { cityPosition: null }
  })
  await closeGap(db, 'city', removedCityPosition, previousCityId)
  await assignEnd(db, listingId, 'city', listing.cityId)
}

export async function placeListingAfterChange(listingId: number, previousCityId: number) {
  await prisma.$transaction(async (transaction) => {
    await lockListing(transaction, listingId)

    const listing = await transaction.listing.findUnique({
      where: { id: listingId },
      select: {
        validated: true,
        cityId: true,
        catalogPosition: true,
        cityPosition: true
      }
    })

    if (!listing)
      return

    if (!listing.validated) {
      if (listing.catalogPosition == null && listing.cityPosition == null)
        return

      const removedCatalogPosition = listing.catalogPosition
      const removedCityPosition = listing.cityPosition
      await transaction.listing.update({
        where: { id: listingId },
        data: {
          catalogPosition: null,
          cityPosition: null
        }
      })
      await closeGap(transaction, 'catalog', removedCatalogPosition)
      await closeGap(transaction, 'city', removedCityPosition, previousCityId)
      return
    }

    if (listing.cityId !== previousCityId)
      await movePublishedCityPosition(transaction, listingId, previousCityId)

    if (listing.catalogPosition == null)
      await assignEnd(transaction, listingId, 'catalog')
    if (listing.cityId === previousCityId && listing.cityPosition == null)
      await assignEnd(transaction, listingId, 'city', listing.cityId)
  })
}

export async function releaseListingPositions(listingId: number) {
  await prisma.$transaction(async (transaction) => {
    await lockListing(transaction, listingId)

    const listing = await transaction.listing.findUnique({
      where: { id: listingId },
      select: {
        validated: true,
        cityId: true,
        catalogPosition: true,
        cityPosition: true
      }
    })

    if (!listing?.validated)
      return

    await transaction.listing.update({
      where: { id: listingId },
      data: {
        catalogPosition: null,
        cityPosition: null
      }
    })
    await closeGap(transaction, 'catalog', listing.catalogPosition)
    await closeGap(transaction, 'city', listing.cityPosition, listing.cityId)
  })
}
