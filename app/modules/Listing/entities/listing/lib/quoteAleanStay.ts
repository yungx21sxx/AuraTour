// Превью тарифов Alean для карточек номеров.
// Каталожные периоды здесь не используются: берётся живой ответ доступности.
// Чекаут повторяет расчёт и выбирает тариф по packetId и roomPlacingId из query.

import type {
  AleanCalculatedPrice,
  AleanHotelDescription,
  RoomCategory,
} from '#shared/types/response/alean.response';
import { mapAleanRoomOffers } from '#shared/booking/mapAleanOffers';
import type { ReservationAbodeTable } from '#server/types/alean.soap';

export interface AleanStayQuote {
  mode: 'stay';
  rooms: RoomCategory[];
  hasOffers: boolean;
}

function sortRoomsByPrice(rooms: RoomCategory[]) {
  return [...rooms].sort((firstRoom, secondRoom) => {
    const firstPrice = firstRoom.calculatedPrices?.[0];
    const secondPrice = secondRoom.calculatedPrices?.[0];

    if (firstPrice && secondPrice) {
      return firstPrice.totalPrice - secondPrice.totalPrice;
    }

    if (firstPrice) {
      return -1;
    }

    if (secondPrice) {
      return 1;
    }

    return 0;
  });
}

// Без таблицы доступности комнаты остаются в исходном порядке и без цен.
export function quoteAleanStay(
  hotel: AleanHotelDescription,
  availableRooms: ReservationAbodeTable | null,
  checkInDate: string | null,
  checkOutDate: string | null,
): AleanStayQuote {
  const rooms = hotel.RoomCategoryList.map((room) => {
    if (!availableRooms || !checkInDate || !checkOutDate || !room.RoomCategoryCID) {
      return {
        ...room,
        calculatedPrices: null,
      };
    }

    const offers = mapAleanRoomOffers(
      availableRooms,
      {
        checkInDate,
        checkOutDate,
      },
      room.RoomCategoryCID,
    );

    if (offers.length === 0) {
      return {
        ...room,
        calculatedPrices: null,
      };
    }

    const calculatedPrices: AleanCalculatedPrice[] = offers.map((offer) => ({
      amount: offer.totalPrice,
      totalPrice: offer.totalPrice,
      dailyPrice: offer.dailyPrice,
      nightsCount: offer.nightsCount,
      packetName: offer.packetName,
      placingName: offer.placingName,
      packetId: offer.packetId,
      roomPlacingId: offer.roomPlacingId,
      available: offer.available,
      confirmRequired: offer.confirmRequired,
      hotelOptionSpecial: offer.hotelOptionSpecial,
      services: offer.services,
      mealServices: offer.mealServices,
    }));

    return {
      ...room,
      calculatedPrices,
    };
  });
  const hasOffers = rooms.some((room) => (room.calculatedPrices?.length ?? 0) > 0);

  return {
    mode: 'stay',
    rooms: hasOffers ? sortRoomsByPrice(rooms) : rooms,
    hasOffers,
  };
}
