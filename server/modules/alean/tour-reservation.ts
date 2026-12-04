import type {
  AleanTourBooking,
  AleanTourBookingTourist,
  AleanTourBookingTransfer
} from '~~/prisma/generated/client'

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

function decodeXml(value: string) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"')
    .replaceAll('&apos;', '\'')
}

function isoDate(value: Date) {
  return value.toISOString().slice(0, 10)
}

function digits(value: string) {
  return value.replace(/\D/g, '')
}

function phoneAddress(value: string) {
  let numbers = digits(value)

  if (numbers.length === 11 && numbers.startsWith('7')) {
    numbers = `8${numbers.slice(1)}`
  }

  if (numbers.length === 10) {
    numbers = `8${numbers}`
  }

  return numbers
}

function tagText(xml: string, name: string) {
  const match = xml.match(
    new RegExp(`<(?:[\\w-]+:)?${name}\\b[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?${name}>`)
  )
  const value = match?.[1]
  return value
    ? decodeXml(value.trim())
    : null
}

export function soapFault(xml: string) {
  return tagText(xml, 'faultstring')
}

export function readableSoap(xml: string) {
  const fault = soapFault(xml)
  if (fault)
    return fault

  const result = tagText(xml, 'return')
  if (result)
    return result

  const text = xml
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return text.slice(0, 500) || 'Пустой ответ Алеана'
}

function attr(xml: string, name: string) {
  const match = xml.match(new RegExp(`\\b${name}="([^"]*)"`))
  const value = match?.[1]
  return value
    ? decodeXml(value)
    : null
}

function attrs(xml: string, name: string) {
  return [
    ...xml.matchAll(new RegExp(`\\b${name}="([^"]*)"`, 'g'))
  ].flatMap((match) => {
    const value = match[1]
    return value
      ? [
          decodeXml(value)
        ]
      : []
  })
}

export type ReservationBooking = AleanTourBooking & {
  tourists: AleanTourBookingTourist[]
  transfer: AleanTourBookingTransfer | null
}

export interface ReservationPlace {
  touristKey: string
  placeKind: string
  /** Числовой TouristType. Для NO_PLACE по доке атрибут не передаётся. */
  touristType: string | null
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

function children(node: unknown, key: string) {
  if (!isRecord(node)) {
    return []
  }

  return asList(node[key])
}

function text(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim()
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value)
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const next = text(item)
      if (next)
        return next
    }
  }

  return ''
}

function integer(value: unknown): number | null {
  if (value === undefined || value === null || value === '') {
    return null
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const next = integer(item)
      if (next != null)
        return next
    }
    return null
  }

  const parsed = Number(value)
  return Number.isFinite(parsed)
    ? Math.trunc(parsed)
    : null
}

function typeCodeFromId(id: string) {
  const stripped = id.replace(/^[A-Z]+/i, '')
  return stripped || id
}

function indexBy(items: Record<string, unknown>[], key: string) {
  const index = new Map<string, Record<string, unknown>>()

  for (const item of items) {
    const id = text(item[key])
    if (id)
      index.set(id, item)
  }

  return index
}

interface PackageTouristType {
  id: string
  code: string
  ageFrom: number | null
  ageTo: number | null
}

interface PlaceSlot {
  placeKind: string
  type: PackageTouristType
}

function readTouristTypes(table: Record<string, unknown>) {
  const types = new Map<string, PackageTouristType>()

  for (const item of children(table.TouristTypeList, 'TouristType')) {
    const id = text(item.TouristTypeID)
    if (!id)
      continue

    const code = text(item.TouristType) || typeCodeFromId(id)
    if (!code)
      continue

    const entry: PackageTouristType = {
      id,
      code,
      ageFrom: integer(item.AgeFrom),
      ageTo: integer(item.AgeTo)
    }
    types.set(id, entry)
    if (!types.has(code))
      types.set(code, entry)
  }

  return types
}

function resolveRowType(
  row: Record<string, unknown>,
  types: Map<string, PackageTouristType>
): PackageTouristType | null {
  const id = text(row.TouristTypeID)
  const rawCode = text(row.TouristType)

  if (id && types.has(id))
    return types.get(id) ?? null
  if (rawCode && types.has(rawCode))
    return types.get(rawCode) ?? null

  for (const type of types.values()) {
    if (rawCode && type.code === rawCode)
      return type
    if (id && (type.id === id || type.code === typeCodeFromId(id)))
      return type
  }

  const code = rawCode || (id
    ? typeCodeFromId(id)
    : '')
  if (!code)
    return null

  return {
    id: id || code,
    code,
    ageFrom: integer(row.AgeFrom),
    ageTo: integer(row.AgeTo)
  }
}

function isAdultType(type: PackageTouristType) {
  return type.ageFrom == null && type.ageTo == null
}

function ageMatches(age: number, type: PackageTouristType) {
  if (isAdultType(type))
    return false
  const from = type.ageFrom ?? 0
  const to = type.ageTo ?? 200
  return age >= from && age <= to
}

function ageOn(birth: Date, on: Date) {
  const by = birth.getUTCFullYear()
  const bm = birth.getUTCMonth()
  const bd = birth.getUTCDate()
  const oy = on.getUTCFullYear()
  const om = on.getUTCMonth()
  const od = on.getUTCDate()
  let age = oy - by
  if (om < bm || (om === bm && od < bd))
    age -= 1
  return age
}

function ageCalcDate(
  ageCalc: string,
  checkIn: Date,
  checkOut: Date
) {
  const kind = ageCalc.trim().toUpperCase()
  if (kind === 'BEGIN_JOURNEY')
    return checkIn
  if (kind === 'JOURNEY_YEAR') {
    return new Date(Date.UTC(checkOut.getUTCFullYear(), 11, 31))
  }
  return checkOut
}

function findOffer(
  table: Record<string, unknown>,
  booking: ReservationBooking
) {
  const rooms = indexBy(children(table.RoomCategoryList, 'RoomCategory'), 'RoomCategoryID')
  const tours = indexBy(children(table.TourList, 'Tour'), 'TourID')
  const packets = indexBy(children(table.PacketList, 'Packet'), 'PacketID')
  const offers = children(table.OfferList, 'Offer')
  const checkIn = isoDate(booking.checkIn)
  const abodeLine = booking.abodeLine?.trim() ?? ''
  const packetName = booking.packetName?.trim() ?? ''

  if (abodeLine) {
    for (const offer of offers) {
      for (const visit of children(offer.VisitList, 'Visit')) {
        if (text(visit.Line) === abodeLine)
          return offer
      }
    }
  }

  for (const offer of offers) {
    const room = rooms.get(text(offer.RoomCategoryID))
    const tour = tours.get(text(offer.TourID))
    const packet = packets.get(text(offer.PacketID))

    if (text(room?.CID) !== booking.roomCategoryCid)
      continue
    if (booking.tourCid && text(tour?.CID) !== booking.tourCid)
      continue
    if (packetName && text(packet?.Name) !== packetName)
      continue

    const visit
      = children(offer.VisitList, 'Visit').find(item => text(item.Begin).startsWith(checkIn))
        ?? children(offer.VisitList, 'Visit')[0]

    if (text(visit?.Line))
      return offer
  }

  return null
}

function expandSlots(
  placing: Record<string, unknown> | undefined,
  types: Map<string, PackageTouristType>
): PlaceSlot[] {
  if (!placing)
    return []

  const slots: PlaceSlot[] = []

  for (const row of children(placing, 'RoomTouristPlacing')) {
    const type = resolveRowType(row, types)
    const placeKind = text(row.PlaceKind)
    const quantity = Math.max(1, integer(row.Quantity) ?? 1)

    if (!type || !placeKind)
      continue

    for (let i = 0; i < quantity; i += 1) {
      slots.push({ placeKind, type })
    }
  }

  return slots
}

function findPlacing(
  placings: Map<string, Record<string, unknown>>,
  offer: Record<string, unknown>,
  booking: ReservationBooking
) {
  const byId = placings.get(text(offer.RoomPlacingID))
  if (byId)
    return byId

  const name = booking.placing.trim()
  if (!name)
    return undefined

  for (const placing of placings.values()) {
    if (text(placing.RoomPlacingName) === name)
      return placing
  }

  return undefined
}

function rangeSpan(type: PackageTouristType) {
  return (type.ageTo ?? 200) - (type.ageFrom ?? 0)
}

function slotsFromGuests(
  tourists: AleanTourBookingTourist[],
  types: Map<string, PackageTouristType>,
  hotelOption: Record<string, unknown> | undefined,
  checkIn: Date,
  checkOut: Date
): PlaceSlot[] {
  const unique = [
    ...new Map([
      ...types.values()
    ].map(type => [type.code, type])).values()
  ]
  const adultType = unique.find(isAdultType)

  if (!adultType) {
    throw new Error('В TouristTypeList пакета нет взрослого типа')
  }

  const calcOn = ageCalcDate(text(hotelOption?.AgeCalc) || 'END_JOURNEY', checkIn, checkOut)
  const noPlaceTo = integer(hotelOption?.NoPlaceTo)

  return tourists.map((tourist) => {
    if (tourist.kind === 'ADULT') {
      return { placeKind: 'BASE', type: adultType }
    }

    const age = ageOn(tourist.birthday, calcOn)
    const freeWithoutPlace = noPlaceTo != null && age < noPlaceTo
    const matches = unique
      .filter(type => ageMatches(age, type))
      .sort((a, b) => rangeSpan(a) - rangeSpan(b))
    const type = matches[0] ?? adultType

    if (!freeWithoutPlace && !matches[0]) {
      throw new Error(`В TouristTypeList нет типа для ребёнка ${age} лет`)
    }

    return {
      placeKind: freeWithoutPlace ? 'NO_PLACE' : 'EXT',
      type
    }
  })
}

function uniqueTypes(types: Map<string, PackageTouristType>) {
  return [
    ...new Map([
      ...types.values()
    ].map(type => [type.code, type])).values()
  ]
}

/**
 * Place строго из RoomTouristPlacing выбранного Offer.
 * Если placing «2взрослых» (2× BASE/UT1) — оба Place с TouristType взрослого,
 * даже если второй гость ребёнок без места в тарифе (проверено live: NO_PLACE → TouristType_Invalid).
 * TouristType на NO_PLACE по доке не передаётся.
 */
export function resolveReservationPlaces(
  table: Record<string, unknown>,
  booking: ReservationBooking
): ReservationPlace[] {
  const tourists = [...booking.tourists].sort((a, b) => a.position - b.position)
  const types = readTouristTypes(table)
  const offer = findOffer(table, booking)

  if (!offer) {
    throw new Error('В таблице пакета нет Offer для выбранного номера')
  }

  if (types.size === 0) {
    throw new Error('В таблице пакета пустой TouristTypeList')
  }

  const hotelOptions = indexBy(children(table.HotelOptionList, 'HotelOption'), 'HotelOptionID')
  const hotelOption = hotelOptions.get(text(offer.HotelOptionID))
  const calcOn = ageCalcDate(
    text(hotelOption?.AgeCalc) || 'END_JOURNEY',
    booking.checkIn,
    booking.checkOut
  )
  const placings = indexBy(children(table.RoomPlacingList, 'RoomPlacing'), 'RoomPlacingID')
  const placing = findPlacing(placings, offer, booking)
  let slots = expandSlots(placing, types)

  if (slots.length === 0) {
    slots = slotsFromGuests(tourists, types, hotelOption, booking.checkIn, booking.checkOut)
  }

  if (slots.length !== tourists.length) {
    throw new Error(
      `Размещение Offer: ${slots.length} мест, в заявке ${tourists.length} туристов`
      + ` (RoomPlacingID=${text(offer.RoomPlacingID) || '—'})`
    )
  }

  const unused = tourists.map(tourist => ({
    tourist,
    age: ageOn(tourist.birthday, calcOn)
  }))
  const places: ReservationPlace[] = []

  for (const slot of slots) {
    const adultSlot = isAdultType(slot.type)
    let index = -1

    if (adultSlot) {
      index = unused.findIndex(({ tourist }) => tourist.kind === 'ADULT')
      // Слот взрослого в placing — ребёнок тоже может его занять (тариф «N взрослых»).
      if (index < 0) {
        index = unused.findIndex(({ tourist }) => tourist.kind === 'CHILD')
      }
    } else {
      index = unused.findIndex(
        ({ tourist, age }) => tourist.kind === 'CHILD' && ageMatches(age, slot.type)
      )
      if (index < 0) {
        index = unused.findIndex(({ tourist }) => tourist.kind === 'CHILD')
      }
    }

    if (index < 0) {
      throw new Error(
        `Нет туриста под PlaceKind=${slot.placeKind} TouristType=${slot.type.code}`
      )
    }

    const [picked] = unused.splice(index, 1)
    if (!picked) {
      throw new Error('Не удалось сопоставить туриста с местом')
    }

    places.push({
      touristKey: picked.tourist.touristKey,
      placeKind: slot.placeKind,
      touristType: slot.placeKind === 'NO_PLACE'
        ? null
        : slot.type.code
    })
  }

  const byKey = new Map(places.map(place => [place.touristKey, place]))
  return tourists.map((tourist) => {
    const place = byKey.get(tourist.touristKey)
    if (!place) {
      throw new Error(`Нет Place для туриста ${tourist.touristKey}`)
    }
    return place
  })
}

export function buildReservationDataXml(
  booking: ReservationBooking,
  places: ReservationPlace[]
) {
  const tourists = [...booking.tourists].sort((a, b) => a.position - b.position)
  const placeByKey = new Map(places.map(place => [place.touristKey, place]))
  const placeXml = tourists
    .map((tourist) => {
      const place = placeByKey.get(tourist.touristKey)
      if (!place) {
        throw new Error(`Нет Place для туриста ${tourist.touristKey}`)
      }

      const typeAttr
        = place.placeKind === 'NO_PLACE' || !place.touristType
          ? ''
          : ` TouristType="${escapeXml(place.touristType)}"`
      return `<Place PlaceKind="${escapeXml(place.placeKind)}"${typeAttr} TouristID="${escapeXml(tourist.touristKey)}"/>`
    })
    .join('')

  const wishesText = booking.transfer?.wishes?.trim() ?? ''
  const wishesId = wishesText ? 'w0' : ''
  const transfer = booking.transfer
    ? `<Transfer Line="${escapeXml(booking.transfer.line)}" ForConnect="${escapeXml(digits(booking.transfer.forConnect))}" NameBoard="${escapeXml(booking.transfer.nameBoard)}"${wishesId
      ? ` WishesID="${wishesId}"`
      : ''}/>`
    : ''
  const wishesList = wishesText
    ? `<WishesList><Wishes WishesID="${wishesId}"><TextWishes><MLText Text="${escapeXml(wishesText)}" Lang="RU"/></TextWishes></Wishes></WishesList>`
    : ''
  const people = tourists
    .map((tourist) => {
      const fullName = [tourist.lastName, tourist.firstName, tourist.middleName]
        .filter(Boolean)
        .join(' ')
      const latinName = [tourist.lastNameLat, tourist.firstNameLat, tourist.middleNameLat]
        .filter(Boolean)
        .join(' ')
      const documentNumber
        = tourist.documentType === 'BIRTH_CERTIFICATE'
          ? tourist.documentNumber.replace(/[-\s]/g, '').slice(0, 20)
          : tourist.documentNumber.trim().slice(0, 20)
      const issueCountry
        = tourist.documentType === 'BIRTH_CERTIFICATE'
          ? 'RU'
          : tourist.documentCountry

      return `<Tourist TouristID="${escapeXml(tourist.touristKey)}" BirthDate="${isoDate(tourist.birthday)}" PassportData="${escapeXml(documentNumber)}" Phone="${escapeXml(digits(tourist.phone))}">
        <FullName>
          <MLText Lang="RU" Text="${escapeXml(fullName)}"/>
          <MLText Lang="EN" Text="${escapeXml(latinName)}"/>
        </FullName>
        <Profile>
          <TouristProfile>
            <Person FirstName="${escapeXml(tourist.firstName)}" LastName="${escapeXml(tourist.lastName)}" MiddleName="${escapeXml(tourist.middleName ?? '')}" FirstNameLat="${escapeXml(tourist.firstNameLat)}" LastNameLat="${escapeXml(tourist.lastNameLat)}" MiddleNameLat="${escapeXml(tourist.middleNameLat ?? '')}" Birthday="${isoDate(tourist.birthday)}" Gender="${tourist.gender}"/>
            <DocumentList>
              <Document Type="${tourist.documentType}" Number="${escapeXml(documentNumber)}" Issued="${isoDate(tourist.documentIssuedAt)}" IssueCountry="${escapeXml(issueCountry)}"/>
            </DocumentList>
            <ContactList>
              <Contact Type="PHONE" Address="${escapeXml(phoneAddress(tourist.phone))}"/>
            </ContactList>
          </TouristProfile>
        </Profile>
      </Tourist>`
    })
    .join('')

  return `<ReservationData xmlns="urn:schemas-som-ru:tws-reservation2Data" SearchToken="${escapeXml(booking.searchToken ?? '')}">
    <ReservationList>
      <PackageReservation>
        <Abode Line="${escapeXml(booking.abodeLine ?? '')}">${placeXml}</Abode>
        <Transportation Line="${escapeXml(booking.transportationLine ?? '')}"/>
        ${transfer}
      </PackageReservation>
    </ReservationList>
    <TouristList>${people}</TouristList>
    ${wishesList}
  </ReservationData>`
}

const reservedResults = new Set([
  'rirReserved',
  'rirReservedNeedConfirmation',
  'rirOrderedByRequest',
  'rirReservedInvoiceNeedless',
  'rirReservedInvoiceIssued',
  'rirReservedInvoiceIssuedWithInfo',
  'rirReservedInvoiceNone'
])

export function parseReservationResponse(xml: string) {
  const detail = tagText(xml, 'OrderBookDetailXML') ?? ''
  const verification = tagText(xml, 'OrderBookVerificationXML') ?? ''
  const orderNumbers = [
    ...new Set(attrs(detail, 'OrderNumber'))
  ]
  const errors = [
    ...attrs(verification, 'ErrorCode'),
    ...verificationParams(verification)
  ].filter(Boolean)

  return {
    orderBookNumber: tagText(xml, 'OrderBookNumber'),
    result: tagText(xml, 'return'),
    autoAvoidDate: attr(detail, 'AutoAvoidDate'),
    orderNumbers,
    errors
  }
}

function verificationParams(xml: string) {
  return [
    ...xml.matchAll(/<Param\b([^>]*)\/?>/g)
  ].flatMap((match) => {
    const chunk = match[1]
    if (!chunk)
      return []

    const name = attr(chunk, 'Name')
    const value = attr(chunk, 'Value')
    const line = [name, value].filter(Boolean).join(': ')
    return line
      ? [line]
      : []
  })
}

export function reservationFailure(reservation: ReturnType<typeof parseReservationResponse>) {
  const number = Number(reservation.orderBookNumber)
  const created
    = Number.isInteger(number)
      && number > 0
      && (!reservation.result || reservedResults.has(reservation.result))

  if (created)
    return null

  return [reservation.result, ...reservation.errors].filter(Boolean).join('. ') || 'Алеан не создал заявку'
}

export function parseInvoiceResponse(xml: string) {
  const items = [
    ...xml.matchAll(/<(?:[\w-]+:)?item\b[^>]*>([\s\S]*?)<\/(?:[\w-]+:)?item>/g)
  ].flatMap(
    (match) => {
      const value = match[1]
      return value
        ? [
            decodeXml(value.trim())
          ]
        : []
    }
  )
  const detail = tagText(xml, 'return') ?? ''
  const source
    = [detail, ...items, xml].find(
      part => part.includes('InvoiceNumber') || part.includes('Total')
    ) ?? xml
  const summary = source.match(/<[^>]*SummaryKind="FULL_PAYMENT"[^>]*>/)
  const summaryTag = summary?.[0] ?? ''

  return {
    invoiceNumber: attr(source, 'InvoiceNumber') ?? tagText(source, 'InvoiceNumber'),
    invoiceDate: attr(source, 'InvoiceDate') ?? tagText(source, 'InvoiceDate'),
    invoiceStatus: attr(source, 'DocumentStatus') ?? tagText(source, 'DocumentStatus'),
    total: attr(source, 'Total') ?? tagText(source, 'Total'),
    currency: attr(source, 'CurrencyISOCode') ?? tagText(source, 'CurrencyISOCode'),
    payDate: attr(source, 'PayDate') ?? tagText(source, 'PayDate'),
    fullPayment: attr(summaryTag, 'Sum') ?? tagText(source, 'Sum'),
    penalty: attr(source, 'Penalty') ?? tagText(source, 'Penalty')
  }
}

export function parseAvoidResponse(xml: string) {
  const result = tagText(xml, 'return')

  return {
    canAvoid: result
      ? result.includes('CanAvoid') && !result.includes('Cannot')
      : null,
    avoidSum: tagText(xml, 'AvoidSum')
  }
}
