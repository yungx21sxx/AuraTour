import { prisma } from '#server/db/prisma'
import { appendListingPositions } from '#server/modules/listing'
import { CacheUtils } from '#server/utils/cache.utils'

export default defineEventHandler(async (event) => {
  const listingId = Number.parseInt(event.context.params?.listingId ?? '', 10)

  if (Number.isNaN(listingId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid listing ID'
    })
  }

  const { managerId } = await readBody(event)

  const updatedListing = await prisma.$transaction(async (transaction) => {
    const listing = await transaction.listing.update({
      where: {
        id: listingId
      },
      data: {
        validated: true,
        manager: {
          connect: {
            id: managerId
          }
        }
      }
    })
    await appendListingPositions(listing.id, transaction)
    return listing
  })
  await CacheUtils.updateCache()
  return updatedListing
})
