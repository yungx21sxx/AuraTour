import {prisma} from "#server/service/prisma.service";

export default defineEventHandler(async event => {
    const userId = parseInt(event.context.params.userId);

    const user  =  await prisma.user.findUnique({
        where: {
            id: userId
        },
        include: {
            BonusTransaction: {
                orderBy: {
                    createdAt: 'desc',
                }
            },
            userBookings: {
                orderBy: {
                    createdAt: 'desc',
                },
                include: {
                    room: {select: {name: true}},
                    listing: {
                        include: {
                            city: true,
                            manualListingData: {
                                include: {
                                    photos: {
                                        select: {
                                            urlMin: true
                                        }
                                    }
                                }
                            },
                        },
                    },
                    managedBy: {
                        select: {
                            name: true,
                            surname: true,
                            id: true,
                            phone: true,
                            avatar: true,
                            telegram: true
                        }
                    },
                },
            }
        }
    })

    const {userBookings, ...userInfo} = user;

    const parsedBookings = userBookings.map(booking => {
        const {listing, ...bookingData} = booking
        return {
            ...bookingData,
            listing: {
                id: listing?.id || null,
                photo: listing?.photos?.[0]?.urlMin || null,
                city: listing?.city?.name || null,
                address: listing?.address || null,
                title: listing?.title || null,
            }
        }
    })

    return {
        ...userInfo,
        userBookings: parsedBookings
    }
})