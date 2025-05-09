import {H3Event} from "h3";
import {prisma} from "~/server/service/prisma.service";

export default defineEventHandler(async (event: H3Event) => {
    const userId = Number(event.context.params.userId);
    const bookings = await prisma.booking.findMany({
        where: {userId},
        orderBy: {
            createdAt: 'desc'
        },
        include: {
            listing: {
                include: {
                    city: true,
                    photos: {
                        select: {
                            urlMin: true
                        }
                    }
                },
            },
            user: {
                select: {
                    id: true,
                    name: true,
                    surname: true,
                    email: true,
                    bonusPoints: true,
                    phone: true,
                }
            },
            managedBy: {
                select: {
                    name: true,
                    surname: true,
                    id: true,
                }
            },
            room: {
                select: {
                    name: true
                }
            },
        },
    })
    return bookings.map(booking => {
        const {listing, ...bookingData} = booking;
        return {
            ...bookingData,
            listing: {
                id: listing.id,
                photo: listing.photos[0]?.urlMin,
                city: listing.city.name,
                address: listing.address,
                title: listing.title,
            }
        }
    });

})