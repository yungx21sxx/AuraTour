import { getAleanAvailabilityWithRetry } from '#server/modules/alean';
import { prisma } from '#server/db/prisma';
import type { ReservationAbodeTable, ReservationParams } from '#server/types/alean.soap';
import { mapAleanRoomOffers as mapSharedAleanRoomOffers } from '#shared/booking/mapAleanOffers';

import { parseAndValidateDates, type BookingGuestsInput } from './pricing-shared';

interface HotelBookingCalculationInput extends BookingGuestsInput {
  cid: string;
  roomId: number;
  checkIn: string;
  checkOut: string;
}

export interface HotelBookingOffer {
  offerKey: string;
  totalPrice: number;
  dailyPrice: number;
  nightsCount: number;
  packetName: string;
  placingName: string;
  packetId: string;
  roomPlacingId: string;
  available: number | null;
  confirmRequired: boolean;
  hotelOptionSpecial: string | null;
  services: Array<{
    id: string;
    name: string;
    typeCid: string;
    typeName: string;
    method: string;
  }>;
  mealServices: Array<{
    id: string;
    name: string;
    typeCid: string;
    typeName: string;
    method: string;
  }>;
}

export interface HotelBookingCalculationResult {
  listingId: number;
  cid: string;
  hotelTitle: string;
  roomId: number;
  roomName: string | null;
  offers: HotelBookingOffer[];
}

function mapAleanRoomOffers(
  availableRooms: ReservationAbodeTable,
  reservationParams: ReservationParams,
  roomCategoryCID: string,
  roomId: number,
) {
  return mapSharedAleanRoomOffers(availableRooms, reservationParams, roomCategoryCID).map(
    (offer) =>
      ({
        ...offer,
        offerKey: [
          roomId,
          offer.packetId,
          offer.roomPlacingId,
          reservationParams.checkInDate,
          reservationParams.checkOutDate,
        ].join(':'),
      }) satisfies HotelBookingOffer,
  );
}

export async function calculateHotelBookingOffers(
  input: HotelBookingCalculationInput,
): Promise<HotelBookingCalculationResult> {
  parseAndValidateDates(input.checkIn, input.checkOut);

  const listing = await prisma.listing.findUnique({
    where: {
      CID: input.cid,
    },
    include: {
      aleanListingData: {
        include: {
          RoomCategoryList: true,
        },
      },
    },
  });

  if (!listing || !listing.aleanListingData) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Отель не найден',
    });
  }

  const room = listing.aleanListingData.RoomCategoryList.find((item) => item.id === input.roomId);

  if (!room || !room.RoomCategoryCID) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Категория номера не найдена',
    });
  }

  const reservationParams: ReservationParams = {
    hotelCIDs: [input.cid],
    checkInDate: input.checkIn,
    checkOutDate: input.checkOut,
    adults: input.adults,
    childrenAges: input.childrenAges ?? [],
  };

  const availableRooms = await getAleanAvailabilityWithRetry(reservationParams);
  const offers = mapAleanRoomOffers(
    availableRooms,
    reservationParams,
    room.RoomCategoryCID,
    room.id,
  );

  return {
    listingId: listing.id,
    cid: input.cid,
    hotelTitle: listing.title,
    roomId: room.id,
    roomName: room.RoomCategoryName || room.RoomCategoryShortName || null,
    offers,
  };
}
