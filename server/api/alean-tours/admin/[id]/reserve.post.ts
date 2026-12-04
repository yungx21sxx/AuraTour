import { createError, defineEventHandler, getRouterParam } from 'h3'
import { prisma } from '#server/db/prisma'
import { invalidateAleanRoomFlightsCache } from '#server/modules/alean/hotel/flight-catalog'
import { parseTourPackageTable } from '#server/modules/alean/hotel/rooms'
import {
  parseLinePackageFlights,
  readRoomReservationLine
} from '#server/modules/alean/hotel/transport'
import { AleanService } from '#server/modules/alean/soap'
import {
  buildReservationDataXml,
  parseAvoidResponse,
  parseInvoiceResponse,
  parseReservationResponse,
  readableSoap,
  reservationFailure,
  resolveReservationPlaces,
  soapFault
} from '#server/modules/alean/tour-reservation'
import { normalizeFlightNumber } from '#shared/utils/tourFlightFilters'
import { loadTourDetail } from '../[id].get'

function readId(event: Parameters<typeof getRouterParam>[0]) {
  const id = Number.parseInt(getRouterParam(event, 'id') ?? '', 10)

  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректный номер заявки' })
  }

  return id
}

function soapDay(date: Date) {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export default defineEventHandler(async (event) => {
  const actor = event.context.user

  if (!actor || !['ADMIN', 'MANAGER'].includes(actor.role ?? '')) {
    throw createError({ statusCode: 403, statusMessage: 'Недостаточно прав' })
  }

  const id = readId(event)
  const booking = await prisma.aleanTourBooking.findUnique({
    where: { id },
    include: {
      tourists: true,
      transfer: true,
      childAges: {
        orderBy: { position: 'asc' }
      }
    }
  })

  if (!booking) {
    throw createError({ statusCode: 404, statusMessage: 'Заявка не найдена' })
  }

  if (!booking.searchToken || !booking.abodeLine || !booking.transportationLine) {
    throw createError({ statusCode: 400, statusMessage: 'Выбор тура для кабинета не сохранён' })
  }

  if (booking.transfer && !booking.transfer.line) {
    throw createError({ statusCode: 400, statusMessage: 'У трансфера нет строки для кабинета' })
  }

  const earliestAleanDate = new Date('1753-01-01T00:00:00Z')
  const invalidTourist = booking.tourists.find(
    tourist =>
      tourist.birthday < earliestAleanDate || tourist.documentIssuedAt < earliestAleanDate
  )

  if (invalidTourist) {
    const name = [invalidTourist.lastName, invalidTourist.firstName].filter(Boolean).join(' ')
    throw createError({
      statusCode: 400,
      statusMessage: `У ${name} дата рождения или выдачи документа раньше 1753 года. Алеан такие даты не принимает`
    })
  }

  if (booking.syncedWithAlean && booking.orderBookNumber) {
    throw createError({ statusCode: 400, statusMessage: 'Заявка уже создана в кабинете Алеан' })
  }

  const service = new AleanService()
  const sessionId = await service.login()
  const checkInDay = soapDay(booking.checkIn)
  const touristAges = [
    ...booking.childAges.map(item => item.age),
    ...new Array(booking.adults).fill(-1)
  ]
  const packageXml = await service.getTourPackageReservationTable({
    sessionId,
    hotelCid: booking.hotelCid,
    departureTownCid: booking.departCityCid,
    beginDateFrom: checkInDay,
    beginDateTill: checkInDay,
    durationFrom: booking.nights,
    durationTill: booking.nights,
    touristAges
  })
  const table = parseTourPackageTable(packageXml)
  const freshLine = readRoomReservationLine(
    table,
    booking.roomCategoryCid,
    checkInDay,
    {
      tourCid: booking.tourCid,
      packetName: booking.packetName,
      placing: booking.placing
    }
  )

  if (!freshLine?.line || !freshLine.searchToken) {
    throw createError({
      statusCode: 502,
      statusMessage: 'Не удалось обновить строку проживания для кабинета'
    })
  }

  const flightBooking = await prisma.aleanTourBookingFlight.findUnique({
    where: { bookingId: id },
    include: { legs: true }
  })
  // Раньше всегда -1 → в ЛК уходил тариф без багажа. Берём выбранные места с багажом.
  const baggagePlaces
    = flightBooking?.baggagePlaces != null && flightBooking.baggagePlaces > 0
      ? flightBooking.baggagePlaces
      : flightBooking?.withBaggage || flightBooking?.backWithBaggage
        ? Math.max(1, touristAges.length)
        : -1
  const lineXml = await service.getAbodeReservationLineTourPackage({
    sessionId,
    reservationLine: freshLine.line,
    searchToken: freshLine.searchToken,
    beginDateFrom: checkInDay,
    beginDateTill: checkInDay,
    durationFrom: booking.nights,
    durationTill: booking.nights,
    departureTownCid: booking.departCityCid,
    baggagePlaces
  })
  const flights = parseLinePackageFlights(lineXml, baggagePlaces)
  const outboundLeg = flightBooking?.legs.find(leg => leg.direction === 'OUTBOUND')
  const inboundLeg = flightBooking?.legs.find(leg => leg.direction === 'INBOUND')

  const flight
    = flights.find(item => item.flight.id === flightBooking?.flightKey)
      ?? flights.find((item) => {
        if (!flightBooking || !outboundLeg || !inboundLeg) {
          return false
        }

        const sameRoute
          = normalizeFlightNumber(item.flight.outbound.flightNumber)
            === normalizeFlightNumber(outboundLeg.flightNumber)
            && normalizeFlightNumber(item.flight.inbound.flightNumber)
            === normalizeFlightNumber(inboundLeg.flightNumber)
            && item.flight.outbound.date.slice(0, 10) === outboundLeg.date.slice(0, 10)
            && item.flight.inbound.date.slice(0, 10) === inboundLeg.date.slice(0, 10)

        if (!sameRoute) {
          return false
        }

        // UI может развернуть places=1 в «только туда/обратно», SOAP отдаёт оба флага true.
        const sameBaggageCount
          = (item.flight.baggagePlaces ?? baggagePlaces) === baggagePlaces
            || baggagePlaces <= 0
        const samePrice = item.flightPrice === flightBooking.price
        const sameFlags
          = item.flight.withBaggage === flightBooking.withBaggage
            && item.flight.backWithBaggage === flightBooking.backWithBaggage
            && item.flight.refundable === flightBooking.refundable
            && item.flight.backRefundable === flightBooking.backRefundable

        return sameBaggageCount && (sameFlags || samePrice)
      })
      ?? null

  if (!flight?.transportationLine) {
    throw createError({
      statusCode: 502,
      statusMessage:
        'Не удалось сопоставить выбранный тариф перелёта (багаж/возврат) для кабинета Алеан'
    })
  }

  const freshBooking = {
    ...booking,
    searchToken: freshLine.searchToken,
    abodeLine: freshLine.line,
    transportationLine: flight.transportationLine,
    transfer:
      booking.transfer && flight.transfers[0]?.line
        ? { ...booking.transfer, line: flight.transfers[0].line }
        : booking.transfer
  }

  let places

  try {
    places = resolveReservationPlaces(table, freshBooking)
  } catch (error) {
    throw createError({
      statusCode: 502,
      statusMessage:
        error instanceof Error
          ? error.message
          : 'Не удалось сопоставить места туристов с размещением Алеан'
    })
  }

  const reservationXml = await service.makeTourPackageReservation(
    sessionId,
    buildReservationDataXml(freshBooking, places)
  )
  const reservation = parseReservationResponse(reservationXml)
  const fault = soapFault(reservationXml)
  const failure = reservationFailure(reservation)
  const orderBookNumber = reservation.orderBookNumber

  if (fault || failure || !orderBookNumber) {
    throw createError({
      statusCode: 502,
      statusMessage: fault || failure || readableSoap(reservationXml)
    })
  }

  await prisma.aleanTourBooking.update({
    where: { id },
    data: {
      syncedWithAlean: true,
      orderBookNumber,
      aleanAutoAvoidDate: reservation.autoAvoidDate,
      searchToken: freshBooking.searchToken,
      abodeLine: freshBooking.abodeLine,
      transportationLine: freshBooking.transportationLine
    }
  })

  await invalidateAleanRoomFlightsCache({
    hotelCID: booking.hotelCid,
    roomCategoryCid: booking.roomCategoryCid,
    departCityCid: booking.departCityCid,
    checkInDate: checkInDay,
    checkOutDate: soapDay(booking.checkOut),
    adults: booking.adults,
    childrenAges: booking.childAges.map(item => item.age),
    tourCid: booking.tourCid ?? undefined
  })

  if (freshBooking.transfer && booking.transfer) {
    await prisma.aleanTourBookingTransfer.update({
      where: { bookingId: id },
      data: { line: freshBooking.transfer.line }
    })
  }

  const warnings: string[] = []
  const orderNumbers = reservation.orderNumbers.length
    ? reservation.orderNumbers
    : booking.transfer
      ? ['1', '2', '3']
      : ['1', '2']

  try {
    const invoiceXml = await service.makeCustomerInvoice(
      sessionId,
      orderBookNumber,
      orderNumbers
    )
    const invoiceFault = soapFault(invoiceXml)

    if (invoiceFault) {
      throw new Error(invoiceFault)
    }

    let invoice = parseInvoiceResponse(invoiceXml)

    if (invoice.invoiceNumber) {
      const detailXml = await service.getCustomerInvoiceDetail(sessionId, invoice.invoiceNumber)
      const detailFault = soapFault(detailXml)

      if (!detailFault) {
        const detail = parseInvoiceResponse(detailXml)
        invoice = {
          invoiceNumber: detail.invoiceNumber ?? invoice.invoiceNumber,
          invoiceDate: detail.invoiceDate ?? invoice.invoiceDate,
          invoiceStatus: detail.invoiceStatus ?? invoice.invoiceStatus,
          total: detail.total ?? invoice.total,
          currency: detail.currency ?? invoice.currency,
          payDate: detail.payDate ?? invoice.payDate,
          fullPayment: detail.fullPayment ?? invoice.fullPayment,
          penalty: detail.penalty ?? invoice.penalty
        }
      }
    }

    await prisma.aleanTourBooking.update({
      where: { id },
      data: {
        aleanInvoiceNumber: invoice.invoiceNumber,
        aleanInvoiceDate: invoice.invoiceDate,
        aleanInvoiceStatus: invoice.invoiceStatus,
        aleanInvoiceTotal: invoice.total,
        aleanCurrency: invoice.currency,
        aleanPayDate: invoice.payDate,
        aleanFullPayment: invoice.fullPayment,
        aleanPenalty: invoice.penalty
      }
    })
  } catch (error) {
    warnings.push(error instanceof Error
      ? error.message
      : 'Не удалось прочитать счёт')
  }

  try {
    const avoidXml = await service.checkAvoidOrderBook(sessionId, orderBookNumber)
    const avoidFault = soapFault(avoidXml)

    if (avoidFault) {
      throw new Error(avoidFault)
    }

    const avoid = parseAvoidResponse(avoidXml)
    await prisma.aleanTourBooking.update({
      where: { id },
      data: {
        aleanCanAvoid: avoid.canAvoid,
        aleanAvoidSum: avoid.avoidSum
      }
    })
  } catch (error) {
    warnings.push(error instanceof Error
      ? error.message
      : 'Не удалось проверить отмену')
  }

  return {
    tour: await loadTourDetail(id),
    warning: warnings.length
      ? warnings.join('. ')
      : null
  }
})
