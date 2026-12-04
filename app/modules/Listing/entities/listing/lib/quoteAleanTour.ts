// Номера страницы тура: только категории из пакета, фото и описание — из документа отеля.
// calculatedPrices не заполняется: это цена проживания для чекаута, а не пакет с перелётом.

import type {
  AleanTourAvailabilityResponse,
  AleanTourFlight,
  AleanTourRoomOffer,
  AleanTourRoomPackage
} from '#shared/types/dto/alean-tour-availability.dto'
import type { AleanHotelDescription, RoomCategory } from '#shared/types/response/alean.response'

export interface AleanTourQuotedPackage extends AleanTourRoomPackage {
  flight: AleanTourFlight | null
  priceKnown?: boolean
  searchToken?: string | null
  abodeLine?: string | null
  transportationLine?: string | null
}

export interface AleanTourQuotedRoom {
  key: string
  room: RoomCategory
  packages: AleanTourQuotedPackage[]
}

export interface AleanTourQuote {
  mode: 'tour'
  rooms: AleanTourQuotedRoom[]
  hasOffers: boolean
  departCityName: string | null
}

function syntheticRoom(offer: AleanTourRoomOffer): RoomCategory {
  return {
    id: offer.roomId ?? 0,
    minPrice: null,
    RoomCategoryShortName: offer.shortName ?? offer.name,
    RoomCategoryName: offer.name,
    RoomTypeShortName: offer.typeName ?? '',
    RoomTypeName: offer.typeName ?? undefined,
    RoomCategoryCID: offer.roomCategoryCid
  }
}

export function quoteAleanTour(
  hotel: AleanHotelDescription,
  availability: AleanTourAvailabilityResponse | null
): AleanTourQuote {
  if (!availability) {
    return {
      mode: 'tour',
      rooms: [],
      hasOffers: false,
      departCityName: null
    }
  }

  const flights = new Map(availability.flights.map(flight => [flight.id, flight]))
  const catalogByCid = new Map(
    hotel.RoomCategoryList.flatMap(room =>
      room.RoomCategoryCID
        ? [
            [room.RoomCategoryCID, room] as const
          ]
        : []
    )
  )
  const rooms = availability.rooms.map(offer => ({
    key: offer.roomCategoryCid,
    room: catalogByCid.get(offer.roomCategoryCid) ?? syntheticRoom(offer),
    packages: offer.packages.map(tourPackage => ({
      ...tourPackage,
      flight: flights.get(tourPackage.flightId) ?? null
    }))
  }))

  return {
    mode: 'tour',
    rooms,
    hasOffers: rooms.some(room => room.packages.length > 0),
    departCityName: availability.departCityName
  }
}
