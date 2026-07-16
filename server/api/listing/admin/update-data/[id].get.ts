import { prisma } from '#server/service/prisma.service';
import type { ListingUpdateDataResponse } from '#shared/types/response/listing-update-data.response';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');

  const listing = await prisma.listing.findUnique({
    where: {
      id: parseInt(<string>id),
    },
    include: {
      manualListingData: {
        include: {
          flatProperties: {
            select: {
              floor: true,
              maxFloor: true,
              elevator: true,
            },
          },
          pricePeriods: true,
          rooms: {
            include: {
              pricePeriods: true,
              amenities: {
                select: { name: true },
              },
              photos: {
                select: {
                  id: true,
                  position: true,
                  urlMin: true,
                },
              },
            },
          },
          videos: true,
          photos: {
            select: {
              id: true,
              urlMin: true,
              position: true,
            },
          },
        },
      },
      owner: {
        select: {
          id: true,
          name: true,
          surname: true,
          email: true,
        },
      },
      amenities: {
        include: {
          amenity: {
            select: { id: true },
          },
        },
      },
      food: {
        include: {
          food: {
            select: { id: true },
          },
        },
      },
      infrastructure: {
        include: {
          infrastructure: {
            select: { id: true },
          },
        },
      },
    },
  });

  if (!listing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Listing not found',
    });
  }
  const { manualListingData, amenities, food, latitude, longitude, infrastructure } = listing;

  const owner: ListingUpdateDataResponse['owner'] = listing.owner
    ? {
        id: listing.owner.id,
        name: listing.owner.name,
        surname: listing.owner.surname ?? '',
        email: listing.owner.email,
      }
    : null;

  const response: ListingUpdateDataResponse = {
    id: listing.id,
    manualListingId: manualListingData?.id ?? null,
    title: listing.title,
    description: manualListingData?.description ?? '',
    minPrice: listing.minPrice ?? null,
    extraPlacesCount: manualListingData?.extraPlacesCount ?? null,
    extraPlacePrice: manualListingData?.extraPlacePrice ?? null,
    extraPlaceFreeAge: manualListingData?.extraPlaceFreeAge ?? null,
    cityId: listing.cityId ?? null,
    typeId: listing.typeId ?? null,
    ownerId: listing.ownerId ?? null,
    managerId: listing.managerId ?? null,
    address: listing.address,
    seaDistance: listing.seaDistance ?? null,
    minDaysOrder: manualListingData?.minDaysOrder ?? 3,
    places: manualListingData?.places ?? null,
    roomCount: manualListingData?.roomCount ?? null,
    area: manualListingData?.area ?? null,
    foodDescription: manualListingData?.foodDescription ?? null,
    flatProperties: manualListingData?.flatProperties ?? null,
    pricePeriods: manualListingData?.pricePeriods ?? [],
    photos:
      manualListingData?.photos.map((p) => ({
        photoId: p.id,
        urlMin: p.urlMin,
        position: p.position ?? undefined,
      })) ?? [],
    videos:
      manualListingData?.videos.map((video) => ({
        videoId: video.id,
        title: video.title,
        url: video.url,
        formatedDuration: video.formatedDuration,
      })) ?? [],
    coords: {
      longitude: longitude ?? null,
      width: latitude ?? null,
    },
    rooms:
      manualListingData?.rooms.map((room) => {
        const { amenities, photos, ...rest } = room;
        return {
          ...rest,
          extraPlaces: rest.extraPlaces ?? 0,
          amenities: amenities.map((a) => a.name),
          photos: photos.map((p) => ({
            photoId: p.id,
            urlMin: p.urlMin,
            position: p.position ?? undefined,
          })),
          pricePeriods: room.pricePeriods ?? [],
        };
      }) ?? [],
    amenities: amenities.map((a) => a.amenity.id),
    foodOptions: food.map((f) => f.food.id),
    infrastructure: infrastructure.map((i) => i.infrastructure.id),
    owner,
  };

  return response;
});
