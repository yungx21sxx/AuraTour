import type { ListingCreateDTO } from '#shared/types/dto/listing-create.dto'

import { prisma } from '#server/db/prisma'
import { placeListingAfterChange } from './position-place'

export async function updateListing(
  listingDto: ListingCreateDTO,
  id: number,
  manualListingId: number,
  isHotelType: boolean,
  userRole: 'ADMIN' | 'MANAGER' | 'LANDLORD' | 'TOURIST'
) {
  const {
    amenities,
    managerId,
    foodOptions,
    ownerId,
    flatProperties,
    photos,
    places,
    rooms: _rooms,
    pricePeriods,
    coords,
    cityId,
    typeId,
    videos: _videos,
    infrastructure,
    description: _description
  } = listingDto

  const photosWithPosition = photos.map((photo, i) => ({
    ...photo,
    position: i
  }))

  if (!id)
    throw new Error('Listing ID is required for update operation.')

  const currentListing = await prisma.listing.findUnique({
    where: { id },
    select: { cityId: true }
  })
  if (!currentListing)
    throw new Error('Listing not found')

  // Присваиваем роль владельцу, если нужно
  if (ownerId) {
    const owner = await prisma.user.findUnique({
      where: { id: ownerId }
    })
    if (owner && !['ADMIN', 'MANAGER'].includes(owner.role)) {
      await prisma.user.update({
        where: { id: ownerId },
        data: { role: 'LANDLORD' }
      })
    }
  }

  // Обновляем базовую запись Listing
  if (coords.longitude === null || coords.width === null) {
    throw new Error('Listing coordinates are required for update operation.')
  }

  const updatedListing = await prisma.listing.update({
    where: { id },
    data: {
      title: listingDto.title,
      minPrice: listingDto.minPrice,
      seaDistance: listingDto.seaDistance,
      address: listingDto.address,
      city: {
        connect: { id: cityId }
      },
      type: {
        connect: { id: typeId }
      },
      manager: managerId
        ? {
            connect: { id: managerId }
          }
        : undefined,
      owner: ownerId
        ? {
            connect: { id: ownerId }
          }
        : { disconnect: true },
      longitude: coords.longitude,
      latitude: coords.width
    },
    include: {
      manualListingData: true
    }
  })

  const normalizeField = (value: number | null | undefined | '') =>
    value === '' || value === undefined || value === null || value === 0
      ? null
      : value

  const existingFlatProperties = await prisma.flatProperties.findUnique({
    where: { flatId: manualListingId },
    select: { flatId: true }
  })

  const flatPropertiesWrite = flatProperties
    ? existingFlatProperties
      ? { update: flatProperties }
      : { create: flatProperties }
    : existingFlatProperties
      ? { delete: true as const }
      : undefined

  // Обновляем ManualListingData
  const manualData = await prisma.manualListingData.update({
    where: { id: manualListingId },
    data: {
      description: listingDto.description,
      extraPlacesCount: normalizeField(listingDto.extraPlacesCount),
      extraPlaceFreeAge: normalizeField(listingDto.extraPlaceFreeAge),
      extraPlacePrice: normalizeField(listingDto.extraPlacePrice),
      minDaysOrder: listingDto.minDaysOrder,
      places: isHotelType ? 100 : places,
      roomCount: listingDto.roomCount,
      area: listingDto.area,
      foodDescription: listingDto.foodDescription,
      ...(flatPropertiesWrite
        ? { flatProperties: flatPropertiesWrite }
        : {})
    }
  })

  // Фото
  await Promise.all(
    photosWithPosition.map(photo =>
      prisma.photo.update({
        where: { id: photo.photoId },
        data: {
          position: photo.position,
          listingId: manualData.id
        }
      })
    )
  )

  // if (videos?.length) {
  // 	await prisma.video.createMany({
  // 		data: videos.map(video => ({
  // 			...video,
  // 			listingId: manualData.id
  // 		}))
  // 	});
  // }

  // Периоды цен
  await prisma.pricePeriod.deleteMany({
    where: { listingId: manualData.id }
  })
  await Promise.all(
    pricePeriods.map(period =>
      prisma.pricePeriod.create({
        data: {
          ...period,
          listingId: manualData.id
        }
      })
    )
  )

  // Удобства, питание, инфраструктура
  await prisma.listingAmenity.deleteMany({
    where: { listingId: id }
  })
  await prisma.listingFood.deleteMany({
    where: { listingId: id }
  })
  await prisma.listingInfrastructure.deleteMany({
    where: { listingId: id }
  })

  await Promise.all(
    amenities.map(amenityId =>
      prisma.listingAmenity.create({
        data: { listingId: id, amenityId }
      })
    )
  )

  await Promise.all(
    foodOptions.map(foodId =>
      prisma.listingFood.create({
        data: { listingId: id, foodId }
      })
    )
  )

  await Promise.all(
    infrastructure.map(infrastructureId =>
      prisma.listingInfrastructure.create({
        data: { listingId: id, infrastructureId }
      })
    )
  )

  // Валидация
  await prisma.listing.update({
    where: { id },
    data: {
      validated: ['ADMIN'].includes(userRole)
    }
  })
  await placeListingAfterChange(id, currentListing.cityId)

  return updatedListing
}
