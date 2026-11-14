const PREPAY_PERCENT = 0.15;

export interface CalculatedPriceSummary {
  totalPrice: number;
  dailyPrice: number;
  nightsCount: number;
  prepay: number;
  atCheckIn: number;
}

export interface BookingGuestsInput {
  adults: number;
  childrenAges: number[];
}

export function parseAndValidateDates(checkIn: string, checkOut: string) {
  const checkInDate = new Date(checkIn);
  const checkOutDate = new Date(checkOut);

  if (Number.isNaN(checkInDate.getTime()) || Number.isNaN(checkOutDate.getTime())) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные даты бронирования',
    });
  }

  if (checkOutDate <= checkInDate) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Дата выезда должна быть позже даты заезда',
    });
  }

  return {
    checkInDate,
    checkOutDate,
  };
}

export function buildPriceSummary(totalPrice: number, nightsCount: number): CalculatedPriceSummary {
  const prepay = parseInt((totalPrice * PREPAY_PERCENT).toFixed(0), 10);

  return {
    totalPrice,
    dailyPrice: Math.trunc(totalPrice / nightsCount),
    nightsCount,
    prepay,
    atCheckIn: totalPrice - prepay,
  };
}
