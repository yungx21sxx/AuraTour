import type { PricePeriodResponse } from '#shared/types/response/listing.response';
import { calculateNights } from '#shared/utils/dates.utils';
import type { AleanPricePeriod } from '#shared/types/response/alean.response';

export interface CatalogCalculatedPrices {
  dailyPrice: number;
  totalPrice: number;
  nightsCount: number;
}

export class PriceUtils {
  isDateInPeriod(date: Date, period: PricePeriodResponse): boolean {
    const day = date.getDate();
    const month = date.getMonth() + 1; // JS months are 0-based

    const startDate = new Date(2000, period.startMonth - 1, period.startDay); // Year is arbitrary
    const endDate = new Date(2000, period.endMonth - 1, period.endDay);

    // If the period spans across the year boundary (e.g., Dec to Jan)
    if (endDate < startDate) {
      return (
        month > period.startMonth ||
        (month === period.startMonth && day >= period.startDay) ||
        month < period.endMonth ||
        (month === period.endMonth && day <= period.endDay)
      );
    }

    // Regular case (within the same year)
    return (
      (month > period.startMonth || (month === period.startMonth && day >= period.startDay)) &&
      (month < period.endMonth || (month === period.endMonth && day <= period.endDay))
    );
  }

  // Helper function to find the price for a specific date
  findPriceForDate(date: Date, pricePeriods: PricePeriodResponse[]): number | null {
    for (const period of pricePeriods) {
      if (this.isDateInPeriod(date, period)) {
        return period.price;
      }
    }
    return null;
  }

  calculateManualPrices(
    pricePeriods: PricePeriodResponse[],
    minPrice: number | null,
    checkIn: Date | null,
    checkOut: Date | null,
  ): CatalogCalculatedPrices | null {
    if (!checkOut || !checkIn || !minPrice || !pricePeriods) {
      return null;
    }

    checkIn = new Date(checkIn);
    checkOut = new Date(checkOut);

    //@ts-ignore
    const dayInMilliseconds = 24 * 60 * 60 * 1000;

    let totalPrice = 0;
    let currentDate = new Date(checkIn.getTime());

    while (currentDate < checkOut) {
      const price = this.findPriceForDate(currentDate, pricePeriods) ?? minPrice;
      totalPrice += price;

      // Move to the next day
      currentDate = new Date(currentDate.getTime() + dayInMilliseconds);
    }

    return {
      totalPrice,
      nightsCount: calculateNights(checkIn, checkOut),
      dailyPrice: Math.trunc(totalPrice / calculateNights(checkIn, checkOut)),
    };
  }

  countDays(startDate: Date, endDate: Date): number {
    const oneDay = 24 * 60 * 60 * 1000; // Количество миллисекунд в одном дне
    const differenceInTime = endDate.getTime() - startDate.getTime();
    return Math.round(differenceInTime / oneDay);
  }

  calculateAleanPrices(
    pricePeriods: AleanPricePeriod[],
    minPrice: number | null,
    checkIn: Date | null,
    checkOut: Date | null,
  ): CatalogCalculatedPrices | null {
    if (!checkOut || !checkIn || !pricePeriods || !minPrice) {
      return null;
    }
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    let totalDays = 0;
    let totalPrice = 0;

    // Сортируем периоды по убыванию цены
    const sortedPeriods = [...pricePeriods].sort((a, b) => b.price - a.price);
    let remainingIntervals = [{ start, end }]; // Интервалы, которые ещё не покрыты

    for (const period of sortedPeriods) {
      const periodStart = new Date(period.startDate);
      const periodEnd = new Date(period.endDate);
      const newRemainingIntervals = [];

      for (const interval of remainingIntervals) {
        const intervalStart = interval.start;
        const intervalEnd = interval.end;

        // Находим пересечение периода с текущим интервалом
        const overlapStart = new Date(Math.max(periodStart.getTime(), intervalStart.getTime()));
        const overlapEnd = new Date(Math.min(periodEnd.getTime(), intervalEnd.getTime()));

        if (overlapStart >= overlapEnd) {
          // Нет пересечения, сохраняем интервал
          newRemainingIntervals.push(interval);
          continue;
        }

        // Добавляем дни пересечения с учётом максимальной цены
        const deltaDays = (overlapEnd.getTime() - overlapStart.getTime()) / (1000 * 3600 * 24);
        const days = Math.ceil(deltaDays);
        totalDays += days;
        totalPrice += days * period.price;

        // Разделяем интервал на части до и после пересечения
        if (intervalStart < overlapStart) {
          newRemainingIntervals.push({ start: intervalStart, end: overlapStart });
        }
        if (overlapEnd < intervalEnd) {
          newRemainingIntervals.push({ start: overlapEnd, end: intervalEnd });
        }
      }

      remainingIntervals = newRemainingIntervals;
    }

    // Добавляем минимальную цену для оставшихся дней
    for (const interval of remainingIntervals) {
      const deltaDays = (interval.end.getTime() - interval.start.getTime()) / (1000 * 3600 * 24);
      const days = Math.ceil(deltaDays);
      totalDays += days;
      totalPrice += days * minPrice;
    }

    // Проверка на случай ошибок в расчётах
    const bookingDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24));
    if (totalDays !== bookingDays) {
      const diff = bookingDays - totalDays;
      totalDays += diff;
      totalPrice += diff * minPrice;
    }

    const dailyPrice = totalPrice / totalDays;
    return {
      dailyPrice: Math.trunc(dailyPrice),
      totalPrice,
      nightsCount: totalDays,
    };
  }
}

const minPrice = 2760;

const periods = [
  {
    id: 42364,
    startDate: '2026-02-10T00:00:00.000Z',
    endDate: '2026-02-28T00:00:00.000Z',
    price: 12000,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42365,
    startDate: '2026-03-01T00:00:00.000Z',
    endDate: '2026-03-03T00:00:00.000Z',
    price: 3200,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42366,
    startDate: '2026-03-04T00:00:00.000Z',
    endDate: '2026-03-06T00:00:00.000Z',
    price: 4000,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42367,
    startDate: '2026-03-07T00:00:00.000Z',
    endDate: '2026-03-09T00:00:00.000Z',
    price: 5200,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42368,
    startDate: '2026-03-10T00:00:00.000Z',
    endDate: '2026-03-22T00:00:00.000Z',
    price: 4000,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42369,
    startDate: '2026-03-23T00:00:00.000Z',
    endDate: '2026-04-19T00:00:00.000Z',
    price: 4000,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42370,
    startDate: '2026-04-20T00:00:00.000Z',
    endDate: '2026-04-30T00:00:00.000Z',
    price: 5500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42371,
    startDate: '2026-05-01T00:00:00.000Z',
    endDate: '2026-05-10T00:00:00.000Z',
    price: 6500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42372,
    startDate: '2026-05-11T00:00:00.000Z',
    endDate: '2026-05-20T00:00:00.000Z',
    price: 5700,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42373,
    startDate: '2026-05-21T00:00:00.000Z',
    endDate: '2026-05-31T00:00:00.000Z',
    price: 6500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42374,
    startDate: '2026-06-01T00:00:00.000Z',
    endDate: '2026-06-10T00:00:00.000Z',
    price: 7000,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42375,
    startDate: '2026-06-11T00:00:00.000Z',
    endDate: '2026-06-20T00:00:00.000Z',
    price: 7500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42376,
    startDate: '2026-06-21T00:00:00.000Z',
    endDate: '2026-06-30T00:00:00.000Z',
    price: 8500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42377,
    startDate: '2026-07-01T00:00:00.000Z',
    endDate: '2026-07-19T00:00:00.000Z',
    price: 9000,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42378,
    startDate: '2026-07-20T00:00:00.000Z',
    endDate: '2026-08-25T00:00:00.000Z',
    price: 9500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42379,
    startDate: '2026-08-26T00:00:00.000Z',
    endDate: '2026-08-31T00:00:00.000Z',
    price: 9000,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42380,
    startDate: '2026-09-01T00:00:00.000Z',
    endDate: '2026-09-06T00:00:00.000Z',
    price: 8700,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42381,
    startDate: '2026-09-07T00:00:00.000Z',
    endDate: '2026-09-15T00:00:00.000Z',
    price: 8500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42382,
    startDate: '2026-09-16T00:00:00.000Z',
    endDate: '2026-09-30T00:00:00.000Z',
    price: 7500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42383,
    startDate: '2026-10-01T00:00:00.000Z',
    endDate: '2026-10-15T00:00:00.000Z',
    price: 6500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42384,
    startDate: '2026-10-16T00:00:00.000Z',
    endDate: '2026-10-31T00:00:00.000Z',
    price: 5500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42385,
    startDate: '2026-11-01T00:00:00.000Z',
    endDate: '2026-11-07T00:00:00.000Z',
    price: 5700,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42386,
    startDate: '2026-11-08T00:00:00.000Z',
    endDate: '2026-11-10T00:00:00.000Z',
    price: 5500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42387,
    startDate: '2026-11-11T00:00:00.000Z',
    endDate: '2026-12-19T00:00:00.000Z',
    price: 4500,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42388,
    startDate: '2026-03-10T00:00:00.000Z',
    endDate: '2026-03-31T00:00:00.000Z',
    price: 2520,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
  {
    id: 42389,
    startDate: '2026-04-01T00:00:00.000Z',
    endDate: '2026-04-19T00:00:00.000Z',
    price: 4000,
    roomCategoryCID: 'standart_2-mes_1-kom_b_b',
  },
];

const priceUtils = new PriceUtils();
const res = priceUtils.calculateAleanPrices(
  periods,
  minPrice,
  '2026-07-07T00:00:00.000Z',
  '2026-07-12T00:00:00.000Z',
);

console.log(res);
