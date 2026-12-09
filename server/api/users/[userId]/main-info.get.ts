import { prisma } from '#server/db/prisma'
import { aleanPhotoUrl } from '#server/modules/alean/photo-url'

export default defineEventHandler(async (event) => {
  const userId = Number.parseInt(event.context.params?.userId ?? '', 10)

  if (Number.isNaN(userId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid user ID'
    })
  }

  const user = await prisma.user.findUnique({
    where: {
      id: userId
    },
    include: {
      BonusTransaction: {
        orderBy: {
          createdAt: 'desc'
        }
      },
      userBookings: {
        orderBy: {
          createdAt: 'desc'
        },
        include: {
          room: {
            select: { name: true }
          },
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
              aleanListingData: {
                include: {
                  HotelImageList: true
                }
              }
            }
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
          }
        }
      }
    }
  })

  if (!user) {
    throw createError({
      statusCode: 404,
      statusMessage: 'User not found'
    })
  }

  const { userBookings, ...userInfo } = user

  const parsedBookings = userBookings.map((booking) => {
    const { listing, ...bookingData } = booking
    return {
      ...bookingData,
      listing: {
        CID: listing?.CID || null,
        id: listing?.id || null,
        photo: listing.manualListingData
          ? listing?.manualListingData?.photos?.[0]?.urlMin
          : listing?.aleanListingData?.HotelImageList?.[0]
            ? aleanPhotoUrl(listing.aleanListingData.HotelImageList[0])
            : null,
        city: listing?.city?.name || null,
        address: listing?.address || null,
        title: listing?.title || null
      }
    }
  })

  return {
    ...userInfo,
    userBookings: parsedBookings
  }
})
