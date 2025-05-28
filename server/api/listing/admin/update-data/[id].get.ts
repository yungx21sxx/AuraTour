import {prisma} from "#server/service/prisma.service";
import type {Photo, Room} from "@prisma/client";
export default defineEventHandler(async (event) => {
    const id = getRouterParam(event, 'id');

    const listing = await prisma.listing.findUnique({
        where: {
            id: parseInt(<string>id)
        },
        include: {
            manualListingData: {
                include: {
                    flatProperties: {
                        select: {
                            floor: true,
                            maxFloor: true,
                            elevator: true,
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
                                    urlMin: true
                                }
                            }
                        }
                    },
                    videos: true,
                    photos: {
                        select: {
                            id: true,
                            urlMin: true,
                            position: true
                        }
                    }
                }
            },
            owner: {
                select: {
                    name: true,
                    surname: true,
                    email: true,
                }
            },
            amenities: {
                include: {
                    amenity: {
                        select: { id: true }
                    }
                }
            },
            food: {
                include: {
                    food: {
                        select: { id: true }
                    }
                }
            },
            infrastructure: {
                include: {
                    infrastructure: {
                        select: { id: true }
                    }
                }
            }
        }
    });

    if (!listing) {
        return { error: 'Listing not found' };
    }
    const {
        manualListingData,
        amenities,
        food,
        latitude,
        longitude,
        infrastructure,
        ...baseListing
    } = listing;

    return {
        ...baseListing,
        manualListingId: manualListingData?.id,
        extraPlacesCount: manualListingData?.extraPlacesCount,
        extraPlacePrice: manualListingData?.extraPlacePrice,
        extraPlaceFreeAge: manualListingData?.extraPlaceFreeAge,
        // Данные из manualListingData
        description: manualListingData?.description ?? '',
        minDaysOrder: manualListingData?.minDaysOrder ?? 3,
        places: manualListingData?.places ?? null,
        roomCount: manualListingData?.roomCount ?? null,
        area: manualListingData?.area ?? null,
        foodDescription: manualListingData?.foodDescription ?? null,

        flatProperties: manualListingData?.flatProperties ?? null,

        pricePeriods: manualListingData?.pricePeriods ?? [],

        photos: manualListingData?.photos.map((p) => ({
            photoId: p.id,
            urlMin: p.urlMin,
            position: p.position
        })) ?? [],

        videos: manualListingData?.videos.map((video) => ({
            videoId: video.id,
            title: video.title,
            duration: video.duration,
            url: video.url,
            formatedDuration: video.formatedDuration
        })) ?? [],
        coords: {
            longitude: longitude,
            width: latitude
        },
        rooms: manualListingData?.rooms.map((room) => {
            const { amenities, photos, ...rest } = room;
            return {
                ...rest,
                amenities: amenities.map((a) => a.name),
                photos: photos.map((p) => ({
                    photoId: p.id,
                    urlMin: p.urlMin,
                    position: p.position
                })),
                pricePeriods: room.pricePeriods ?? []
            };
        }) ?? [],

        // Прочие поля
        amenities: amenities.map((a) => a.amenity.id),
        foodOptions: food.map((f) => f.food.id),
        infrastructure: infrastructure.map((i) => i.infrastructure.id)
    };
});