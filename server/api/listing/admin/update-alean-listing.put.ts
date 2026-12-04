// types/api/listing/admin/update-alean-listing.put.ts
import { prisma } from '#server/db/prisma'
import { CacheUtils } from '#server/utils/cache.utils'

interface UpdateAleanListingDTO {
  listingCID: string
  minPrice?: number
  typeId?: number
  amenities?: number[]
  foodOptions?: number[]
  infrastructure?: number[]
}

export default defineEventHandler(async (event) => {
  const body = await readBody<UpdateAleanListingDTO>(event, { strict: true })

  const userRole = event.context?.user?.role
  if (!userRole || userRole !== 'ADMIN') {
    return sendError(event, createError({ statusCode: 403, statusMessage: 'Forbidden' }))
  }

  const { listingCID, minPrice, typeId, amenities, foodOptions, infrastructure } = body

  if (!listingCID) {
    return sendError(event, createError({ statusCode: 400, statusMessage: 'CID is required' }))
  }

  const listing = await prisma.listing.findUnique({
    where: { CID: listingCID }
  })

  if (!listing || listing.sourceType !== 'ALEAN') {
    return sendError(event, createError({ statusCode: 404, statusMessage: 'Listing not found' }))
  }

  const data: any = {}
  if (typeof minPrice === 'number')
    data.minPrice = minPrice
  if (typeof typeId === 'number') {
    data.type = {
      connect: { id: typeId }
    }
  }

  const updatedListing = await prisma.listing.update({
    where: { id: listing.id },
    data
  })

  if (Array.isArray(amenities)) {
    await prisma.listingAmenity.deleteMany({
      where: { listingId: listing.id }
    })
    if (amenities.length > 0) {
      await prisma.listingAmenity.createMany({
        data: amenities.map(amenityId => ({ listingId: listing.id, amenityId }))
      })
    }
  }

  if (Array.isArray(foodOptions)) {
    await prisma.listingFood.deleteMany({
      where: { listingId: listing.id }
    })
    if (foodOptions.length > 0) {
      await prisma.listingFood.createMany({
        data: foodOptions.map(foodId => ({ listingId: listing.id, foodId }))
      })
    }
  }

  if (Array.isArray(infrastructure)) {
    await prisma.listingInfrastructure.deleteMany({
      where: { listingId: listing.id }
    })
    if (infrastructure.length > 0) {
      await prisma.listingInfrastructure.createMany({
        data: infrastructure.map(infrastructureId => ({
          listingId: listing.id,
          infrastructureId
        }))
      })
    }
  }

  await CacheUtils.updateCache()

  return {
    id: updatedListing.id,
    minPrice: updatedListing.minPrice,
    typeId: updatedListing.typeId
  }
})
