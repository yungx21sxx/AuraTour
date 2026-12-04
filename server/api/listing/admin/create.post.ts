import type { Prisma } from '~~/prisma/generated/client'
import type { ListingCreateDTO } from '#shared/types/dto/listing-create.dto'
import { prisma } from '#server/db/prisma'
import { appendListingPositions } from '#server/modules/listing'
import { CacheUtils } from '#server/utils/cache.utils'

export default defineEventHandler(async (event) => {
  const listing = await readBody<ListingCreateDTO>(event, { strict: true })
  const user = event.context.user

  if (listing.coords.longitude === null || listing.coords.width === null) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Listing coordinates are required.'
    })
  }

  if (user.role === 'TOURIST') {
    await prisma.user.update({
      where: { id: user.id },
      data: { role: 'LANDLORD' }
    })
  }

  const createByUser = ['TOURIST', 'LANDLORD'].includes(user.role)
  const createdByManager = user.role === 'MANAGER'

  const photosWithPosition = listing.photos.map((photo, index) => ({
    ...photo,
    position: index
  }))
  const normalizeField = (value: number | null | undefined | '') =>
    value === '' || value === undefined || value === null || value === 0
      ? null
      : value

  const manualListingData: Prisma.ManualListingDataCreateWithoutListingInput = {
    description: listing.description,
    minDaysOrder: listing.minDaysOrder || 3,
    foodDescription: listing.foodDescription || undefined,
    area: listing.area || undefined,
    roomCount: listing.roomCount || undefined,
    places: listing.places || undefined,
    extraPlacesCount: normalizeField(listing.extraPlacesCount),
    extraPlaceFreeAge: normalizeField(listing.extraPlaceFreeAge),
    extraPlacePrice: normalizeField(listing.extraPlacePrice),
    pricePeriods: {
      create: listing.pricePeriods || []
    },
    photos: {
      connect: listing.photos.map(photo => ({ id: photo.photoId }))
    },
    flatProperties:
      listing.typeId === 1 && listing.flatProperties
        ? { create: listing.flatProperties }
        : undefined,
    rooms: listing.rooms.length
      ? {
          create: listing.rooms.map<Prisma.RoomCreateWithoutListingInput>((room) => {
            const {
              amenities,
              pricePeriods,
              photos,
              id: _roomId,
              includedDescription,
              ...roomData
            } = room
            return {
              ...roomData,
              includedDescription: includedDescription ?? undefined,
              photos: {
                connect: photos.map(photo => ({ id: photo.photoId }))
              },
              pricePeriods: {
                create: pricePeriods
              },
              amenities: {
                create: amenities.map(a => ({ name: a }))
              }
            }
          })
        }
      : undefined
  }

  const query: Prisma.ListingCreateInput = {
    title: listing.title,
    address: listing.address,
    seaDistance: listing.seaDistance,
    type: {
      connect: { id: listing.typeId }
    },
    city: {
      connect: { id: listing.cityId }
    },
    longitude: listing.coords.longitude,
    latitude: listing.coords.width,
    validated: !['TOURIST', 'LANDLORD', 'MANAGER'].includes(user.role),
    minPrice: listing.minPrice,
    manualListingData: {
      create: manualListingData
    }
  }

  if (!createByUser && !createdByManager) {
    if (listing.managerId) {
      query.manager = {
        connect: { id: listing.managerId }
      }
    }
    if (listing.ownerId) {
      query.owner = {
        connect: { id: listing.ownerId }
      }
    }
  } else {
    query.owner = {
      connect: { id: user.id }
    }
  }
  try {
    const createdListing = await prisma.$transaction(async (transaction) => {
      const created = await transaction.listing.create({
        data: query
      })
      if (created.validated)
        await appendListingPositions(created.id, transaction)
      return created
    })

    await Promise.all(
      photosWithPosition.map(listingPhoto =>
        prisma.photo.update({
          where: { id: listingPhoto.photoId },
          data: { position: listingPhoto.position }
        })
      )
    )

    await Promise.all(
      listing.amenities.map(amenityId =>
        prisma.listingAmenity.create({
          data: {
            listingId: createdListing.id,
            amenityId
          }
        })
      )
    )

    await Promise.all(
      listing.foodOptions.map(foodId =>
        prisma.listingFood.create({
          data: {
            listingId: createdListing.id,
            foodId
          }
        })
      )
    )

    await Promise.all(
      listing.infrastructure.map(infrastructureId =>
        prisma.listingInfrastructure.create({
          data: {
            listingId: createdListing.id,
            infrastructureId
          }
        })
      )
    )

    CacheUtils.updateCache().then(() => console.log(`Listing and cache updated: ${new Date()}`))

    return createdListing
  } catch (e) {
    console.error(e)
    throw e
  }
})
