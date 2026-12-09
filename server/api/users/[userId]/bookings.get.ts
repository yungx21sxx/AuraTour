import type { H3Event } from 'h3'
import { prisma } from '#server/db/prisma'
import { aleanPhotoUrl } from '#server/modules/alean/photo-url'

export default defineEventHandler(async (event: H3Event) => {
  const userId = Number(event.context.params?.userId)
  const bookings = await prisma.booking.findMany({
    where: { userId },
    orderBy: {
      createdAt: 'desc'
    },
    include: {
      listing: {
        include: {
          city: true,
          manualListingData: {
            include: {
              photos: true
            }
          },
          aleanListingData: {
            include: {
              HotelImageList: true
            }
          }
        }
      },
      user: {
        select: {
          id: true,
          name: true,
          surname: true,
          email: true,
          bonusPoints: true,
          phone: true
        }
      },
      managedBy: {
        select: {
          name: true,
          surname: true,
          id: true
        }
      },
      room: {
        select: {
          name: true
        }
      },
      aleanRoom: {
        select: {
          RoomCategoryName: true
        }
      },
      aleanBookingPacket: {
        select: {
          packetName: true,
          placingName: true
        }
      }
    }
  })
  return bookings.map((booking) => {
    const { listing, ...bookingData } = booking
    return {
      ...bookingData,
      listing: {
        isHotelType: !!booking.roomId || !!booking.aleanRoomId,
        CID: listing.CID,
        id: listing.id,
        photo: listing?.manualListingData
          ? listing.manualListingData.photos[0]?.urlMin
          : listing?.aleanListingData?.HotelImageList[0]
            ? aleanPhotoUrl(listing.aleanListingData.HotelImageList[0])
            : null,
        city: listing.city.name,
        address: listing.address,
        title: listing.title
      }
    }
  })
})
