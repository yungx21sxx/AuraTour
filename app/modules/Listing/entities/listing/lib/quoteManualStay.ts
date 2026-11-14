// Превью цены своего объекта. Не мутирует ответ API.
// null у доп. места значит «гости не помещаются», а не «нет тарифа».
// Итоговая сумма брони всё равно считается на сервере тем же calculateExtraPlaceCost.

import type {
  ManualListingDataResponse,
  ManualRoomDataResponse,
} from '#shared/types/response/listing.response';
import { calculateExtraPlaceCost } from '#shared/booking/extraPlaceCost';
import type { Stay } from '#shared/booking/stayQuery';
import type { CatalogCalculatedPrices, PriceUtils } from '#shared/utils/price.utils';

export interface ManualStayQuote {
  calculatedPrices: CatalogCalculatedPrices | null;
  rooms: ManualRoomDataResponse[];
  unavailable: boolean;
}

function sortRoomsByPrice(rooms: ManualRoomDataResponse[]) {
  return [...rooms].sort((firstRoom, secondRoom) => {
    if (firstRoom.calculatedPrices && secondRoom.calculatedPrices) {
      return firstRoom.calculatedPrices.totalPrice - secondRoom.calculatedPrices.totalPrice;
    }

    if (firstRoom.calculatedPrices) {
      return -1;
    }

    if (secondRoom.calculatedPrices) {
      return 1;
    }

    return 0;
  });
}

// Квартира получает одну сумму, объект с комнатами — сумму на каждой комнате.
// Комнаты с ценой сортируются выше и по возрастанию totalPrice.
export function quoteManualStay(
  listing: ManualListingDataResponse,
  stay: Stay,
  priceUtils: PriceUtils,
): ManualStayQuote {
  const roomsWithoutPrices = listing.rooms.map((room) => ({
    ...room,
    calculatedPrices: null,
  }));
  const options = {
    extraPlaceFreeAge: listing.extraPlaceFreeAge,
    extraPlacePrice: listing.extraPlacePrice,
  };
  const guests = {
    adults: stay.adults,
    childrenAges: stay.childrenAges,
  };
  const isHotel = listing.rooms.length > 0;

  if (!stay.checkIn || !stay.checkOut) {
    const extraCost = isHotel
      ? 0
      : calculateExtraPlaceCost(options, guests, listing.places ?? 0, listing.extraPlacesCount);

    return {
      calculatedPrices: null,
      rooms: roomsWithoutPrices,
      unavailable: !isHotel && extraCost === null,
    };
  }

  if (isHotel) {
    const rooms = listing.rooms.map((room) => {
      const extraCost = calculateExtraPlaceCost(
        options,
        guests,
        room.places ?? 0,
        room.extraPlaces ?? 0,
      );

      if (extraCost === null) {
        return {
          ...room,
          calculatedPrices: null,
        };
      }

      const basePrice = priceUtils.calculateManualPrices(
        room.pricePeriods,
        room.minPrice,
        stay.checkIn as Date,
        stay.checkOut as Date,
      );

      return {
        ...room,
        calculatedPrices: basePrice
          ? {
              ...basePrice,
              totalPrice: basePrice.totalPrice + extraCost,
            }
          : null,
      };
    });

    return {
      calculatedPrices: null,
      rooms: sortRoomsByPrice(rooms),
      unavailable: false,
    };
  }

  const extraCost = calculateExtraPlaceCost(
    options,
    guests,
    listing.places ?? 0,
    listing.extraPlacesCount,
  );

  if (extraCost === null) {
    return {
      calculatedPrices: null,
      rooms: roomsWithoutPrices,
      unavailable: true,
    };
  }

  const basePrice = priceUtils.calculateManualPrices(
    listing.pricePeriods,
    listing.minPrice,
    stay.checkIn,
    stay.checkOut,
  );

  return {
    calculatedPrices: basePrice
      ? {
          ...basePrice,
          totalPrice: basePrice.totalPrice + extraCost,
        }
      : null,
    rooms: roomsWithoutPrices,
    unavailable: false,
  };
}
