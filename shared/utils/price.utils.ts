import type {PricePeriodResponse} from "#shared/types/response/listing.response";
import {calculateNights} from "#shared/utils/dates.utils";
import type {AleanPricePeriod} from "#shared/types/response/alean.response";

export interface CatalogCalculatedPrices {dailyPrice: number, totalPrice: number, nightsCount: number}

export class PriceUtils {
    isDateInPeriod(date: Date, period: PricePeriodResponse): boolean {
        const day = date.getDate();
        const month = date.getMonth() + 1; // JS months are 0-based

        const startDate = new Date(2000, period.startMonth - 1, period.startDay); // Year is arbitrary
        const endDate = new Date(2000, period.endMonth - 1, period.endDay);

        // If the period spans across the year boundary (e.g., Dec to Jan)
        if (endDate < startDate) {
            return (
                (month > period.startMonth || (month === period.startMonth && day >= period.startDay)) ||
                (month < period.endMonth || (month === period.endMonth && day <= period.endDay))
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


    calculateManualPrices(pricePeriods: PricePeriodResponse[], minPrice: number | null, checkIn: Date | null, checkOut: Date | null): CatalogCalculatedPrices | null {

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
            dailyPrice: Math.trunc(totalPrice / calculateNights(checkIn, checkOut))
        };
    }

    countDays(startDate: Date, endDate: Date): number {
        const oneDay = 24 * 60 * 60 * 1000; // Количество миллисекунд в одном дне
        const differenceInTime = endDate.getTime() - startDate.getTime();
        return Math.round(differenceInTime / oneDay);
    }

    calculateAleanPrices(pricePeriods: AleanPricePeriod[], minPrice: number | null, checkIn: Date | null, checkOut: Date | null): CatalogCalculatedPrices | null {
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
            nightsCount: totalDays
        };
    }
}

