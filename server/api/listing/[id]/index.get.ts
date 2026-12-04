import type {
  ManualListingDataResponse,
  PhotoResponse,
  PricePeriodResponse
} from '#shared/types/response/listing.response'
import { prisma } from '#server/db/prisma'
import { getManualReviewSummary } from '#server/modules/listing/reviews'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  const listing = await prisma.listing.findUnique({
    where: {
      id: parseInt(id as string)
    },
    include: {
      manualListingData: {
        include: {
          flatProperties: true,
          videos: true,
          photos: {
            select: {
              id: true,
              urlMin: true,
              urlFull: true,
              position: true
            }
          },
          pricePeriods: true,
          rooms: {
            include: {
              pricePeriods: true,
              amenities: {
                select: { name: true }
              },
              photos: {
                select: {
                  id: true,
                  position: true,
                  urlMin: true,
                  urlFull: true
                }
              }
            }
          }
        }
      },
      city: {
        select: {
          id: true,
          name: true,
          slug: true,
          region: {
            select: { id: true, name: true }
          }
        }
      },
      type: {
        select: { id: true, name: true, value: true }
      },
      manager: {
        select: {
          id: true,
          name: true,
          surname: true,
          phone: true,
          avatar: true,
          maxMessengerLink: true,
          telegram: true
        }
      },
      owner: {
        select: {
          id: true,
          name: true,
          surname: true,
          phone: true
        }
      },
      amenities: {
        include: {
          amenity: {
            select: { name: true }
          }
        }
      },
      infrastructure: {
        include: {
          infrastructure: {
            select: { name: true }
          }
        }
      },
      food: {
        include: {
          food: {
            select: { name: true }
          }
        }
      }
      // Другие необходимые поля
    }
  })

  if (!listing || !listing.manualListingData)
    throw createError({ statusCode: 404, message: 'Listing not found' })

  if (listing.manualListingData?.rooms.length === 0) {
    setResponseHeader(event, 'X-Robots-Tag', 'noindex, nofollow')
  }

  const mapPhoto = (photo: {
    id: number
    position: number | null
    urlMin: string
    urlFull: string
  }): PhotoResponse => ({
    id: photo.id,
    index: photo.position ?? 0,
    urlMin: photo.urlMin,
    urlFull: photo.urlFull
  })

  const mapPricePeriod = (pp: any): PricePeriodResponse => ({
    startDay: pp.startDay,
    endDay: pp.endDay,
    startMonth: pp.startMonth,
    endMonth: pp.endMonth,
    price: pp.price
  })

  const lowestRatedListing = await prisma.listing.findFirst({
    orderBy: {
      score: 'asc'
    }
  })

  const highestRatedListing = await prisma.listing.findFirst({
    orderBy: {
      score: 'desc'
    }
  })

  const response: ManualListingDataResponse = {
    id: listing.id,
    score: listing.score,
    createdAt: listing.createdAt.toISOString(),
    highestScore: highestRatedListing ? highestRatedListing.score : 0,
    lowestScore: lowestRatedListing ? lowestRatedListing.score : 0,
    CID: listing.CID ?? undefined,
    isHotelType: listing.manualListingData.rooms.length > 0,
    validated: listing.validated,
    sourceType: listing.sourceType as 'ALEAN' | 'MANUAL',
    city: {
      id: listing.city.id,
      name: listing.city.name,
      slug: listing.city.slug,
      region: { id: listing.city.region.id, name: listing.city.region.name }
    },
    type: { id: listing.type.id, name: listing.type.name, value: listing.type.value },
    seaDistance: listing.seaDistance ?? null,
    address: listing.address,
    title: listing.title,
    minPrice: listing.minPrice ?? 0,
    hotelLevel: listing.hotelLevel,
    longitude: listing.longitude,
    latitude: listing.latitude,
    manager: listing.manager
      ? {
          id: listing.manager.id,
          avatar: listing.manager.avatar,
          name: listing.manager.name,
          phone: listing.manager.phone,
          maxMessengerLink: listing.manager.maxMessengerLink,
          telegram: listing.manager.telegram
        }
      : undefined,
    owner: listing.owner
      ? {
          id: listing.owner.id,
          name: listing.owner.name,
          phone: listing.owner.phone ?? ''
        }
      : undefined,
    amenities: listing.amenities.map(a => a.amenity.name),
    food: listing.food.map(f => f.food.name),
    infrastructure: listing.infrastructure.map(i => i.infrastructure.name),
    calculatedPrices: null,

    description: listing.manualListingData.description,
    minDaysOrder: listing.manualListingData.minDaysOrder,
    flatProperties: listing.manualListingData.flatProperties
      ? {
          maxFloor: listing.manualListingData.flatProperties.maxFloor,
          elevator: listing.manualListingData.flatProperties.elevator,
          floor: listing.manualListingData.flatProperties.floor
        }
      : null,
    places: listing.manualListingData.places ?? null,
    roomCount: listing.manualListingData.roomCount ?? null,
    area: listing.manualListingData.area ?? null,
    photos: listing.manualListingData.photos
      .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
      .map(mapPhoto),
    videos: listing.manualListingData.videos.map(v => ({
      id: v.id,
      url: v.url,
      title: v.title ?? '',
      duration: String(v.duration ?? ''),
      formatedDuration: v.formatedDuration
    })),
    extraPlacePrice: listing.manualListingData.extraPlacePrice ?? null,
    extraPlaceFreeAge: listing.manualListingData.extraPlaceFreeAge ?? null,
    extraPlacesCount: listing.manualListingData.extraPlacesCount ?? null,
    pricePeriods: listing.manualListingData.pricePeriods.map(mapPricePeriod),
    foodDescription: listing.manualListingData.foodDescription ?? null,
    rooms: listing.manualListingData.rooms.map(room => ({
      id: room.id,
      name: room.name,
      places: room.places,
      extraPlaces: room.extraPlaces ?? null,
      area: room.area,
      roomCount: room.roomCount,
      minPrice: room.minPrice,
      calculatedPrices: null,
      pricePeriods: room.pricePeriods.map(mapPricePeriod),
      amenities: room.amenities.map(a => a.name),
      photos: room.photos.sort((a, b) => (a.position ?? 0) - (b.position ?? 0)).map(mapPhoto),
      includedDescription: room.includedDescription
    })),
    ...(await getManualReviewSummary(listing.id))
  }

  return response
})
