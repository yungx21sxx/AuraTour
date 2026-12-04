import fs from 'node:fs'
import { prisma } from '#server/db/prisma'
import { releaseListingPositions } from '#server/modules/listing'
import { CacheUtils } from '#server/utils/cache.utils'
import { photoPath } from '#server/utils/media-storage'

export default defineEventHandler(async (event) => {
  try {
    const id = getRouterParam(event, 'id')

    const listing = await prisma.listing.findUnique({
      where: {
        id: parseInt(<string>id)
      },
      include: {
        manualListingData: {
          include: {
            photos: true,
            rooms: {
              include: {
                photos: true
              }
            }
          }
        }
      }
    })

    if (!listing)
      return null

    await releaseListingPositions(listing.id)
    const deletedListing = await prisma.listing.delete({
      where: {
        id: parseInt(id as string)
      }
    })

    if (listing.manualListingData) {
      for (const photo of listing.manualListingData.photos) {
        const filePathFull = photoPath(photo.urlFull)
        const filePathMin = photoPath(photo.urlMin)
        if (!fs.existsSync(filePathFull) || !fs.existsSync(filePathMin)) {
          continue
        }
        fs.rmSync(filePathFull)
        fs.rmSync(filePathMin)
      }
      if (listing.manualListingData.rooms && listing.manualListingData.rooms.length > 0) {
        for (const room of listing.manualListingData.rooms) {
          for (const photo of room.photos) {
            const filePathFull = photoPath(photo.urlFull)
            const filePathMin = photoPath(photo.urlMin)
            if (!fs.existsSync(filePathFull) || !fs.existsSync(filePathMin)) {
              continue
            }
            fs.rmSync(filePathFull)
            fs.rmSync(filePathMin)
          }
        }
      }
    }

    await CacheUtils.updateCache()
    return deletedListing
  } catch (error) {
    console.error(error)
  }
})
