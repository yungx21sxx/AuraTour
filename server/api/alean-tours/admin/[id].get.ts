import type { Prisma } from '~~/prisma/generated/client'
import type { AleanTourBookingAdminDetail } from '#shared/types/response/alean-tour-booking-admin.response'
import { createError, defineEventHandler, getRouterParam } from 'h3'
import { prisma } from '#server/db/prisma'
import { aleanPhotoUrl } from '#server/modules/alean/photo-url'

const TOUR_PROFIT_RATE = 0.1

const tourDetailInclude = {
  childAges: {
    orderBy: { position: 'asc' as const }
  },
  tourists: {
    orderBy: { position: 'asc' as const }
  },
  flight: {
    include: { legs: true, services: true }
  },
  transfer: true,
  services: true,
  user: {
    select: {
      id: true,
      name: true,
      surname: true,
      email: true,
      phone: true
    }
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
            orderBy: { id: 'asc' as const }
          }
        }
      },
      aleanListingData: {
        select: {
          HotelImageList: {
            select: { Url: true, localUrl: true },
            take: 1,
            orderBy: { Index: 'asc' as const }
          }
        }
      }
    }
  }
} satisfies Prisma.AleanTourBookingInclude

type TourDetailRecord = Prisma.AleanTourBookingGetPayload<{ include: typeof tourDetailInclude }>

function toIsoDate(value: Date) {
  return value.toISOString().slice(0, 10)
}

function assertStaff(event: { context: { user?: { role?: string } | null } }) {
  const user = event.context.user

  if (!user || !['ADMIN', 'MANAGER'].includes(user.role ?? '')) {
    throw createError({ statusCode: 403, statusMessage: 'Недостаточно прав' })
  }
}

function readId(event: Parameters<typeof getRouterParam>[0]) {
  const id = Number.parseInt(getRouterParam(event, 'id') ?? '', 10)

  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректный номер заявки' })
  }

  return id
}

export function mapTourDetail(booking: TourDetailRecord): AleanTourBookingAdminDetail {
  const photo
    = booking.listing?.manualListingData?.photos[0]?.urlMin
      ?? (booking.listing?.aleanListingData?.HotelImageList[0]
        ? aleanPhotoUrl(booking.listing.aleanListingData.HotelImageList[0])
        : null)
      ?? null

  return {
    id: booking.id,
    uuid: booking.uuid,
    status: booking.status,
    createdAt: booking.createdAt.toISOString(),
    hotelName: booking.hotelName,
    hotelCid: booking.hotelCid,
    roomName: booking.roomName,
    roomCategoryCid: booking.roomCategoryCid,
    city: booking.listing?.city?.name ?? null,
    photo,
    departCityName: booking.departCityName,
    tourName: booking.tourName,
    packetName: booking.packetName,
    placing: booking.placing,
    checkIn: toIsoDate(booking.checkIn),
    checkOut: toIsoDate(booking.checkOut),
    nights: booking.nights,
    adults: booking.adults,
    childrenAges: booking.childAges.map(item => item.age),
    stayPrice: booking.stayPrice,
    flightPrice: booking.flightPrice,
    transferPrice: booking.transferPrice,
    totalPrice: booking.totalPrice,
    profit: Math.round(booking.totalPrice * TOUR_PROFIT_RATE),
    confirmRequired: booking.confirmRequired,
    contactEmail: booking.contactEmail,
    contactPhone: booking.contactPhone,
    user: booking.user,
    tourists: booking.tourists.map(tourist => ({
      id: tourist.id,
      kind: tourist.kind,
      childAge: tourist.childAge,
      lastName: tourist.lastName,
      firstName: tourist.firstName,
      middleName: tourist.middleName,
      lastNameLat: tourist.lastNameLat,
      firstNameLat: tourist.firstNameLat,
      middleNameLat: tourist.middleNameLat,
      birthday: toIsoDate(tourist.birthday),
      gender: tourist.gender,
      documentType: tourist.documentType,
      documentNumber: tourist.documentNumber,
      documentIssuedAt: toIsoDate(tourist.documentIssuedAt),
      documentCountry: tourist.documentCountry,
      phone: tourist.phone
    })),
    flight: booking.flight
      ? {
          placeClass: booking.flight.placeClass,
          withBaggage: booking.flight.withBaggage,
          refundable: booking.flight.refundable,
          backWithBaggage: booking.flight.backWithBaggage,
          backRefundable: booking.flight.backRefundable,
          baggagePlaces: booking.flight.baggagePlaces,
          legs: booking.flight.legs.map(leg => ({
            direction: leg.direction,
            date: leg.date,
            carrier: leg.carrier,
            flightNumber: leg.flightNumber,
            departureAirport: leg.departureAirport,
            arrivalAirport: leg.arrivalAirport,
            departureTime: leg.departureTime,
            arrivalTime: leg.arrivalTime,
            duration: leg.duration
          })),
          services: booking.flight.services.map(service => service.name)
        }
      : null,
    transfer: booking.transfer
      ? {
          name: booking.transfer.name,
          price: booking.transfer.price,
          required: booking.transfer.required,
          forConnect: booking.transfer.forConnect,
          nameBoard: booking.transfer.nameBoard,
          wishes: booking.transfer.wishes
        }
      : null,
    meals: booking.services.filter(service => service.isMeal).map(service => service.name),
    services: booking.services.filter(service => !service.isMeal).map(service => service.name),
    searchToken: booking.searchToken,
    abodeLine: booking.abodeLine,
    transportationLine: booking.transportationLine,
    transferLine: booking.transfer?.line ?? null,
    orderBookNumber: booking.orderBookNumber,
    syncedWithAlean: booking.syncedWithAlean,
    aleanAutoAvoidDate: booking.aleanAutoAvoidDate,
    aleanInvoiceTotal: booking.aleanInvoiceTotal,
    aleanCurrency: booking.aleanCurrency,
    aleanPayDate: booking.aleanPayDate,
    aleanInvoiceNumber: booking.aleanInvoiceNumber,
    aleanInvoiceDate: booking.aleanInvoiceDate,
    aleanInvoiceStatus: booking.aleanInvoiceStatus,
    aleanFullPayment: booking.aleanFullPayment,
    aleanPenalty: booking.aleanPenalty,
    aleanCanAvoid: booking.aleanCanAvoid,
    aleanAvoidSum: booking.aleanAvoidSum
  }
}

export async function loadTourDetail(id: number) {
  const booking = await prisma.aleanTourBooking.findUnique({
    where: { id },
    include: tourDetailInclude
  })

  if (!booking) {
    throw createError({ statusCode: 404, statusMessage: 'Заявка не найдена' })
  }

  return mapTourDetail(booking)
}

export default defineEventHandler(async (event) => {
  assertStaff(event as unknown as { context: { user?: { role?: string } | null } })
  return loadTourDetail(readId(event))
})
