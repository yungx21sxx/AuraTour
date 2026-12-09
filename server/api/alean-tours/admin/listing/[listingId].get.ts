import type { AleanTourBookingAdminListResponse } from '#shared/types/response/alean-tour-booking-admin.response'
import { createError, defineEventHandler } from 'h3'
import { prisma } from '#server/db/prisma'
import { aleanPhotoUrl } from '#server/modules/alean/photo-url'

const TOUR_PROFIT_RATE = 0.1

function toIsoDate(value: Date) {
  return value.toISOString().slice(0, 10)
}

function getListingPhoto(listing: {
  city?: { name: string } | null
  manualListingData?: { photos: Array<{ urlMin: string }> } | null
  aleanListingData?: { HotelImageList: Array<{ Url: string, localUrl?: string | null }> } | null
} | null) {
  if (listing?.manualListingData?.photos?.length) {
    return listing.manualListingData.photos[0]?.urlMin ?? null
  }

  if (listing?.aleanListingData?.HotelImageList?.length) {
    return listing.aleanListingData.HotelImageList[0]
      ? aleanPhotoUrl(listing.aleanListingData.HotelImageList[0])
      : null
  }

  return null
}

export default defineEventHandler(async (event): Promise<AleanTourBookingAdminListResponse> => {
  const user = event.context.user

  if (!user || !['ADMIN', 'MANAGER'].includes(user.role)) {
    throw createError({ statusCode: 403, statusMessage: 'Недостаточно прав' })
  }

  const listingId = Number(event.context.params?.listingId)

  if (!Number.isFinite(listingId) || listingId <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректный id объекта' })
  }

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: { id: true }
  })

  if (!listing) {
    throw createError({ statusCode: 404, statusMessage: 'Объект не найден' })
  }

  const [bookings, aggregate] = await Promise.all([
    prisma.aleanTourBooking.findMany({
      where: { listingId },
      orderBy: { createdAt: 'desc' },
      include: {
        childAges: {
          orderBy: { position: 'asc' },
          select: { age: true }
        },
        tourists: {
          orderBy: { position: 'asc' },
          take: 1,
          select: { lastName: true, firstName: true, middleName: true }
        },
        listing: {
          select: {
            city: {
              select: { name: true }
            },
            manualListingData: {
              select: {
                photos: {
                  select: { urlMin: true },
                  take: 1,
                  orderBy: { id: 'asc' }
                }
              }
            },
            aleanListingData: {
              select: {
                HotelImageList: {
                  select: { Url: true, localUrl: true },
                  take: 1,
                  orderBy: { Index: 'asc' }
                }
              }
            }
          }
        }
      }
    }),
    prisma.aleanTourBooking.aggregate({
      where: { listingId },
      _count: { _all: true },
      _sum: { totalPrice: true, nights: true }
    })
  ])

  const totalPrice = aggregate._sum.totalPrice ?? 0
  const nights = aggregate._sum.nights ?? 0
  const profit = Math.round(totalPrice * TOUR_PROFIT_RATE)

  return {
    items: bookings.map((booking) => {
      const tourist = booking.tourists[0]
      const guestName = tourist
        ? [tourist.lastName, tourist.firstName, tourist.middleName].filter(Boolean).join(' ')
        : ''

      return {
        id: booking.id,
        status: booking.status,
        hotelName: booking.hotelName,
        hotelCid: booking.hotelCid,
        roomName: booking.roomName,
        departCityName: booking.departCityName,
        packetName: booking.packetName,
        checkIn: toIsoDate(booking.checkIn),
        checkOut: toIsoDate(booking.checkOut),
        nights: booking.nights,
        adults: booking.adults,
        childrenAges: booking.childAges.map(item => item.age),
        totalPrice: booking.totalPrice,
        profit: Math.round(booking.totalPrice * TOUR_PROFIT_RATE),
        contactEmail: booking.contactEmail,
        contactPhone: booking.contactPhone,
        guestName,
        createdAt: booking.createdAt.toISOString(),
        photo: getListingPhoto(booking.listing),
        city: booking.listing?.city?.name ?? null
      }
    }),
    summary: {
      bookings: aggregate._count._all,
      totalPrice,
      prepay: profit,
      nights
    }
  }
})
