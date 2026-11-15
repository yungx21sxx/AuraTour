import { prisma } from '#server/db/prisma';
import { calculateExtraPlaceCost } from '#shared/booking/extraPlaceCost';
import { PriceUtils } from '#shared/utils/price.utils';

import {
  buildPriceSummary,
  parseAndValidateDates,
  type BookingGuestsInput,
  type CalculatedPriceSummary,
} from './pricing-shared';

interface ManualBookingCalculationInput extends BookingGuestsInput {
  listingId: number;
  roomId?: number | null;
  checkIn: string;
  checkOut: string;
}

export interface ManualBookingCalculationResult {
  listingId: number;
  roomId: number | null;
  listingTitle: string;
  roomName: string | null;
  isHotelType: boolean;
  price: CalculatedPriceSummary;
}

const priceUtils = new PriceUtils();

export async function calculateManualBookingPrice(
  input: ManualBookingCalculationInput,
): Promise<ManualBookingCalculationResult> {
  const { checkInDate, checkOutDate } = parseAndValidateDates(input.checkIn, input.checkOut);

  const listing = await prisma.listing.findUnique({
    where: {
      id: input.listingId,
    },
    include: {
      manualListingData: {
        include: {
          pricePeriods: true,
          rooms: {
            include: {
              pricePeriods: true,
            },
          },
        },
      },
    },
  });

  if (!listing || !listing.manualListingData) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Объект не найден',
    });
  }

  const isHotelType = listing.manualListingData.rooms.length > 0;
  const extraPlaceOptions = {
    extraPlaceFreeAge: listing.manualListingData.extraPlaceFreeAge,
    extraPlacePrice: listing.manualListingData.extraPlacePrice,
  };

  if (isHotelType) {
    if (!input.roomId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Не указан номер для бронирования',
      });
    }

    const room = listing.manualListingData.rooms.find((item) => item.id === input.roomId);

    if (!room) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Номер не найден',
      });
    }

    const extraCost = calculateExtraPlaceCost(
      extraPlaceOptions,
      input,
      room.places ?? 0,
      room.extraPlaces ?? 0,
    );

    if (extraCost === null) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Номер недоступен для выбранного количества гостей',
      });
    }

    const basePrice = priceUtils.calculateManualPrices(
      room.pricePeriods,
      room.minPrice,
      checkInDate,
      checkOutDate,
    );

    if (!basePrice) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Не удалось рассчитать стоимость бронирования',
      });
    }

    return {
      listingId: listing.id,
      roomId: room.id,
      listingTitle: listing.title,
      roomName: room.name,
      isHotelType: true,
      price: buildPriceSummary(basePrice.totalPrice + extraCost, basePrice.nightsCount),
    };
  }

  const extraCost = calculateExtraPlaceCost(
    extraPlaceOptions,
    input,
    listing.manualListingData.places ?? 0,
    listing.manualListingData.extraPlacesCount ?? 0,
  );

  if (extraCost === null) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Объект недоступен для выбранного количества гостей',
    });
  }

  const basePrice = priceUtils.calculateManualPrices(
    listing.manualListingData.pricePeriods,
    listing.minPrice,
    checkInDate,
    checkOutDate,
  );

  if (!basePrice) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не удалось рассчитать стоимость бронирования',
    });
  }

  return {
    listingId: listing.id,
    roomId: null,
    listingTitle: listing.title,
    roomName: null,
    isHotelType: false,
    price: buildPriceSummary(basePrice.totalPrice + extraCost, basePrice.nightsCount),
  };
}
