// Рейсы одного номера. Строка проживания берётся из пакета, тарифы — из GetAbodeReservationLineTourPackage.

import type {
  AleanTourFlight,
  AleanTourFlightLeg,
  AleanTourTransfer
} from '#shared/types/dto/alean-tour-availability.dto'
import { XMLParser } from 'fast-xml-parser'
import { decode } from 'html-entities'

export interface RoomReservationLine {
  line: string
  searchToken: string
}

export interface PricedRoomFlight {
  flightPrice: number
  transportationLine: string
  flight: AleanTourFlight
  transfers: AleanTourTransfer[]
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asList(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.filter(isRecord)
  }

  return isRecord(value)
    ? [value]
    : []
}

function text(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim()
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }

  return ''
}

function clock(value: unknown): string {
  const raw = text(value)

  return raw.length >= 5
    ? raw.slice(0, 5)
    : raw
}

/** «UT268 AER-VKO 1015» → «UT268» — иначе одни рейсы плодятся дублями. */
function flightNumber(value: unknown): string {
  const cleaned = text(value)
    .replace(/^рейс\s*/i, '')
    .replace(/№\s*/g, '')
    .trim()
    .toUpperCase()

  if (!cleaned) {
    return ''
  }

  const match = cleaned.match(/^([A-ZА-ЯЁ]{1,3}\s*\d{1,4})/)

  if (match?.[1]) {
    return match[1].replace(/\s+/g, '')
  }

  return cleaned.split(/\s+/)[0] ?? cleaned
}

function rubles(value: unknown): number {
  const parsed = Number(value)

  return Number.isFinite(parsed)
    ? Math.round(parsed)
    : 0
}

function flag(value: unknown): boolean {
  return value === true || value === 'true'
}

function indexBy(items: Record<string, unknown>[], key: string) {
  const index = new Map<string, Record<string, unknown>>()

  for (const item of items) {
    const id = text(item[key])

    if (id) {
      index.set(id, item)
    }
  }

  return index
}

function children(node: unknown, key: string) {
  if (!isRecord(node)) {
    return []
  }

  return asList(node[key])
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  trimValues: true
})

function embeddedTable(soapXml: string, responseSuffix: string, tableName: string) {
  const doc = parser.parse(soapXml) as unknown
  const envelope = isRecord(doc)
    ? doc['SOAP-ENV:Envelope']
    : null
  const body = isRecord(envelope)
    ? envelope['SOAP-ENV:Body']
    : null

  if (!isRecord(body)) {
    return null
  }

  const response = Object.entries(body).find(([key, value]) => {
    return key.endsWith(responseSuffix) && isRecord(value)
  })?.[1]

  if (!isRecord(response)) {
    return null
  }

  const raw = response.return
  const xml = typeof raw === 'string'
    ? raw
    : isRecord(raw)
      ? text(raw['#text'])
      : ''

  if (!xml) {
    return null
  }

  const parsed = parser.parse(decode(xml)) as unknown
  const table = isRecord(parsed)
    ? parsed[tableName]
    : null

  return isRecord(table)
    ? table
    : null
}

export function readRoomReservationLine(
  table: Record<string, unknown>,
  roomCategoryCid: string,
  checkIn: string,
  match: {
    tourCid?: string | null
    packetName?: string | null
    placing?: string | null
  } = {}
): RoomReservationLine | null {
  const rooms = indexBy(children(table.RoomCategoryList, 'RoomCategory'), 'RoomCategoryID')
  const tours = indexBy(children(table.TourList, 'Tour'), 'TourID')
  const packets = indexBy(children(table.PacketList, 'Packet'), 'PacketID')
  const placings = indexBy(children(table.RoomPlacingList, 'RoomPlacing'), 'RoomPlacingID')
  const searchToken = text(table.SearchToken)
  const tourCid = match.tourCid?.trim() || null
  const packetName = match.packetName?.trim() || null
  const placingName = match.placing?.trim() || null

  for (const offer of children(table.OfferList, 'Offer')) {
    const room = rooms.get(text(offer.RoomCategoryID))
    const tour = tours.get(text(offer.TourID))
    const packet = packets.get(text(offer.PacketID))
    const placing = placings.get(text(offer.RoomPlacingID))

    if (text(room?.CID) !== roomCategoryCid) {
      continue
    }

    if (tourCid && text(tour?.CID) !== tourCid) {
      continue
    }

    if (packetName && text(packet?.Name) !== packetName) {
      continue
    }

    if (placingName && text(placing?.RoomPlacingName) !== placingName) {
      continue
    }

    const visit
      = children(offer.VisitList, 'Visit').find(item => text(item.Begin).startsWith(checkIn))
        ?? children(offer.VisitList, 'Visit')[0]
    const line = text(visit?.Line)

    if (line) {
      return { line, searchToken }
    }
  }

  return null
}

function leg(
  trip: Record<string, unknown> | undefined,
  date: string,
  ports: Map<string, Record<string, unknown>>
): AleanTourFlightLeg {
  const departure = ports.get(text(trip?.DeparturePortID))
  const arrival = ports.get(text(trip?.ArrivalPortID))

  return {
    date,
    carrier: text(trip?.CarrierName),
    flightNumber: flightNumber(trip?.TripNumber),
    departureAirport: text(departure?.Name),
    arrivalAirport: text(arrival?.Name),
    departureTime: clock(trip?.DepartureTime),
    arrivalTime: clock(trip?.ArrivalTime),
    duration: clock(trip?.TripTimeAmount)
  }
}

function readTransferRoutes(table: Record<string, unknown>) {
  const catalog = indexBy(children(table.TransferList, 'Transfer'), 'TransferID')
  const sets = new Map<string, AleanTourTransfer[]>()

  for (const list of children(table.TransferOfferSetList, 'TransferOfferList')) {
    const setId = text(list.TransferSetID)
    const offers = children(list, 'TransferOffer').flatMap((offer) => {
      const transfer = catalog.get(text(offer.TransferID))
      const name = text(transfer?.Name)

      if (!setId || !name) {
        return []
      }

      return [
        {
          id: `${setId}:${text(offer.TransferID)}`,
          name,
          price: rubles(offer.Cost),
          required: flag(offer.OrderRequired),
          line: text(offer.Line)
        }
      ]
    })

    if (setId) {
      sets.set(setId, offers)
    }
  }

  const routes = new Map<string, string>()

  for (const offer of children(table.OfferList, 'Offer')) {
    for (const visit of children(offer.VisitList, 'Visit')) {
      for (const route of children(visit.TransferSetTable, 'TransferSet')) {
        const arrival = text(route.ArrivalPortID)
        const departure = text(route.DeparturePortID)
        const setId = text(route.TransferSetID)

        if (arrival && departure && setId) {
          routes.set(`${arrival}|${departure}`, setId)
        }
      }
    }
  }

  return {
    forTrip(outbound: Record<string, unknown> | undefined, inbound: Record<string, unknown> | undefined) {
      const setId = routes.get(`${text(outbound?.ArrivalPortID)}|${text(inbound?.DeparturePortID)}`)

      return setId
        ? (sets.get(setId) ?? [])
        : []
    }
  }
}

export function parseLinePackageFlights(soapXml: string, baggagePlaces = -1): PricedRoomFlight[] {
  const table = embeddedTable(
    soapXml,
    'GetAbodeReservationLineTourPackageResponse',
    'AbodePackageTable'
  )

  if (!table) {
    return []
  }

  const trips = indexBy(children(table.TripList, 'Trip'), 'TripID')
  const transferRoutes = readTransferRoutes(table)
  const ports = indexBy(children(table.PortList, 'Port'), 'PortID')
  const services = indexBy(children(table.ServiceList, 'Service'), 'ServiceID')
  const placeClasses = new Map<string, string>()

  for (const transportType of children(table.TransportTypeList, 'TransportType')) {
    for (const placeClass of children(transportType.PlaceClassList, 'PlaceClass')) {
      const id = text(placeClass.PlaceClassID)

      if (id) {
        placeClasses.set(id, text(placeClass.Name))
      }
    }
  }

  const offers = children(table.TransportationOfferSetList, 'TransportationOfferList').flatMap(
    list => children(list, 'TransportationOffer')
  )
  const flights: PricedRoomFlight[] = []
  const seen = new Set<string>()

  for (const offer of offers) {
    const outboundTrip = trips.get(text(offer.TripID))
    const inboundTrip = trips.get(text(offer.BackTripID))
    const outboundNumber = flightNumber(outboundTrip?.TripNumber)
    const inboundNumber = flightNumber(inboundTrip?.TripNumber)
    const placeClass = placeClasses.get(text(offer.PlaceClassID)) || null
    const baggage = [
      flag(offer.WithBaggage)
        ? '1'
        : '0',
      flag(offer.BackWithBaggage)
        ? '1'
        : '0',
      flag(offer.Refundable)
        ? '1'
        : '0',
      flag(offer.BackRefundable)
        ? '1'
        : '0'
    ].join('')
    const id = [
      outboundNumber,
      text(offer.TripDate),
      inboundNumber,
      text(offer.BackTripDate),
      placeClass ?? '',
      baggage,
      text(offer.Cost)
    ].join(':')

    if (!outboundNumber || !inboundNumber || seen.has(id)) {
      continue
    }

    seen.add(id)
    const serviceNames = [outboundTrip, inboundTrip].flatMap(trip =>
      text(trip?.ServiceList)
        .split(/\s+/)
        .map(serviceId => text(services.get(serviceId)?.Name))
        .filter(Boolean)
    )

    flights.push({
      flightPrice: rubles(offer.Cost),
      transportationLine: text(offer.Line),
      flight: {
        id,
        price: rubles(offer.Cost),
        placeClass,
        withBaggage: flag(offer.WithBaggage),
        refundable: flag(offer.Refundable),
        backWithBaggage: flag(offer.BackWithBaggage),
        backRefundable: flag(offer.BackRefundable),
        baggagePlaces,
        services: [
          ...new Set(serviceNames)
        ],
        fareKnown: true,
        outbound: leg(outboundTrip, text(offer.TripDate), ports),
        inbound: leg(inboundTrip, text(offer.BackTripDate), ports)
      },
      transfers: transferRoutes.forTrip(outboundTrip, inboundTrip)
    })
  }

  return flights.sort((left, right) => left.flightPrice - right.flightPrice)
}
