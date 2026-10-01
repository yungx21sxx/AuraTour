import { prisma } from '#server/service/prisma.service';
import { createError } from 'h3';

export interface StatisticsRequestBody {
  startDate?: string | null;
  endDate?: string | null;
}

export interface StatisticsMetrics {
  submits: number;
  bookings: number;
  whatsup: number;
  revenue: number;
}

export interface StatisticsMonthlyPoint extends StatisticsMetrics {
  month: string;
  label: string;
}

export interface StatisticsCity {
  cityName: string;
  metrics: StatisticsMetrics;
  listingTypes: {
    listingType: string;
    metrics: StatisticsMetrics;
  }[];
}

interface StatisticsDateFilters {
  dateFilter: {
    createdAt?: {
      gte: Date;
      lte: Date;
    };
  };
  statisticsDateFilter: {
    date?: {
      gte: Date;
      lte: Date;
    };
  };
}

export function createStatisticsDateFilters({
  startDate,
  endDate,
}: StatisticsRequestBody): StatisticsDateFilters {
  const dateFilter: StatisticsDateFilters['dateFilter'] = {};
  const statisticsDateFilter: StatisticsDateFilters['statisticsDateFilter'] = {};

  if (startDate && endDate && startDate.trim() !== '' && endDate.trim() !== '') {
    const startDateUTC = new Date(`${startDate}T00:00:00.000Z`);
    const endDateUTC = new Date(`${endDate}T23:59:59.999Z`);

    if (Number.isNaN(startDateUTC.getTime()) || Number.isNaN(endDateUTC.getTime())) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Invalid date format. Use YYYY-MM-DD format.',
      });
    }

    if (startDateUTC > endDateUTC) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Start date must be before or equal to end date.',
      });
    }

    dateFilter.createdAt = {
      gte: startDateUTC,
      lte: endDateUTC,
    };

    statisticsDateFilter.date = {
      gte: startDateUTC,
      lte: endDateUTC,
    };
  }

  return {
    dateFilter,
    statisticsDateFilter,
  };
}

export async function getCitiesStatistics(body: StatisticsRequestBody) {
  const { dateFilter, statisticsDateFilter } = createStatisticsDateFilters(body);

  const cities = await prisma.city.findMany({
    include: {
      listings: {
        include: {
          type: true,
          bookings: {
            where: dateFilter,
            select: {
              status: true,
              totalPrice: true,
            },
          },
          statistics: {
            where: statisticsDateFilter,
            select: {
              whatsup: true,
            },
          },
        },
      },
    },
  });

  const cityStatistics: StatisticsCity[] = cities.map((city) => {
    const listingTypeGroups = new Map<string, typeof city.listings>();

    city.listings.forEach((listing) => {
      const typeName = listing.type.name;
      if (!listingTypeGroups.has(typeName)) {
        listingTypeGroups.set(typeName, []);
      }
      listingTypeGroups.get(typeName)!.push(listing);
    });

    let citySubmits = 0;
    let cityBookings = 0;
    let cityWhatsup = 0;
    let cityRevenue = 0;

    const listingTypes = Array.from(listingTypeGroups.entries()).map(([typeName, listings]) => {
      let typeSubmits = 0;
      let typeBookings = 0;
      let typeWhatsup = 0;
      let typeRevenue = 0;

      listings.forEach((listing) => {
        listing.bookings.forEach((booking) => {
          if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') {
            typeBookings++;
            typeSubmits++;
            typeRevenue += (booking.totalPrice || 0) * 0.1;
          } else {
            typeSubmits++;
          }
        });

        listing.statistics.forEach((stat) => {
          typeWhatsup += stat.whatsup;
        });
      });

      citySubmits += typeSubmits;
      cityBookings += typeBookings;
      cityWhatsup += typeWhatsup;
      cityRevenue += typeRevenue;

      return {
        listingType: typeName,
        metrics: {
          submits: typeSubmits,
          bookings: typeBookings,
          whatsup: typeWhatsup,
          revenue: Math.round(typeRevenue * 100) / 100,
        },
      };
    });

    return {
      cityName: city.name,
      metrics: {
        submits: citySubmits,
        bookings: cityBookings,
        whatsup: cityWhatsup,
        revenue: Math.round(cityRevenue * 100) / 100,
      },
      listingTypes,
    };
  });

  const filteredCities = cityStatistics.filter(
    (city) =>
      city.metrics.submits > 0 ||
      city.metrics.bookings > 0 ||
      city.metrics.whatsup > 0 ||
      city.metrics.revenue > 0,
  );

  filteredCities.sort((a, b) => b.metrics.submits - a.metrics.submits);

  const allStatistics = filteredCities.reduce<StatisticsMetrics>(
    (total, city) => ({
      submits: total.submits + city.metrics.submits,
      bookings: total.bookings + city.metrics.bookings,
      whatsup: total.whatsup + city.metrics.whatsup,
      revenue: Math.round((total.revenue + city.metrics.revenue) * 100) / 100,
    }),
    { submits: 0, bookings: 0, whatsup: 0, revenue: 0 },
  );

  return {
    allStatistics,
    cities: filteredCities,
  };
}

function getMonthKey(date: Date) {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function getMonthStart(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1));
}

function getMonthLabel(date: Date) {
  const formatter = new Intl.DateTimeFormat('ru-RU', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  });

  const label = formatter.format(date).replace('.', '');
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function buildMonthRange(start: Date, end: Date) {
  const months: Date[] = [];
  const cursor = getMonthStart(start);
  const endMonth = getMonthStart(end);

  while (cursor <= endMonth) {
    months.push(new Date(cursor));
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }

  return months;
}

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_DAILY_RANGE_DAYS = 90;
const MAX_CHART_POINTS = 10;

function buildDailyBuckets(start: Date, end: Date) {
  const startDay = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const endDay = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  const days = Math.round((endDay - startDay) / DAY_MS) + 1;
  const count = Math.min(days, MAX_CHART_POINTS);
  const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'UTC',
  });

  return Array.from({ length: count }, (_, index) => {
    const firstDay = new Date(startDay + Math.floor((index * days) / count) * DAY_MS);
    const lastDay = new Date(startDay + (Math.floor(((index + 1) * days) / count) - 1) * DAY_MS);
    const endExclusive = new Date(lastDay.getTime() + DAY_MS);
    const firstLabel = dateFormatter.format(firstDay);
    const lastLabel = dateFormatter.format(lastDay);

    return {
      endExclusive,
      point: {
        month: firstDay.toISOString().slice(0, 10),
        label: firstLabel === lastLabel ? firstLabel : `${firstLabel}–${lastLabel}`,
        submits: 0,
        bookings: 0,
        whatsup: 0,
        revenue: 0,
      } satisfies StatisticsMonthlyPoint,
    };
  });
}

export async function getSummaryMonthlyStatistics(body: StatisticsRequestBody) {
  const { dateFilter, statisticsDateFilter } = createStatisticsDateFilters(body);

  const [bookings, listingStatistics] = await Promise.all([
    prisma.booking.findMany({
      where: dateFilter,
      select: {
        createdAt: true,
        status: true,
        totalPrice: true,
      },
    }),
    prisma.listingStatistic.findMany({
      where: statisticsDateFilter,
      select: {
        date: true,
        whatsup: true,
      },
    }),
  ]);

  const selectedStart = dateFilter.createdAt?.gte;
  const selectedEnd = dateFilter.createdAt?.lte;
  const dailyBuckets =
    selectedStart &&
    selectedEnd &&
    Math.round(
      (Date.UTC(selectedEnd.getUTCFullYear(), selectedEnd.getUTCMonth(), selectedEnd.getUTCDate()) -
        Date.UTC(
          selectedStart.getUTCFullYear(),
          selectedStart.getUTCMonth(),
          selectedStart.getUTCDate(),
        )) /
        DAY_MS,
    ) < MAX_DAILY_RANGE_DAYS
      ? buildDailyBuckets(selectedStart, selectedEnd)
      : null;

  const monthMap = new Map<string, StatisticsMonthlyPoint>();

  const ensurePoint = (date: Date) => {
    if (dailyBuckets) {
      return dailyBuckets.find((bucket) => date < bucket.endExclusive)!.point;
    }

    const monthStart = getMonthStart(date);
    const monthKey = getMonthKey(monthStart);

    if (!monthMap.has(monthKey)) {
      monthMap.set(monthKey, {
        month: monthKey,
        label: getMonthLabel(monthStart),
        submits: 0,
        bookings: 0,
        whatsup: 0,
        revenue: 0,
      });
    }

    return monthMap.get(monthKey)!;
  };

  bookings.forEach((booking) => {
    const monthEntry = ensurePoint(booking.createdAt);
    monthEntry.submits += 1;

    if (booking.status === 'CONFIRMED' || booking.status === 'COMPLETED') {
      monthEntry.bookings += 1;
      monthEntry.revenue =
        Math.round((monthEntry.revenue + (booking.totalPrice || 0) * 0.1) * 100) / 100;
    }
  });

  listingStatistics.forEach((stat) => {
    const monthEntry = ensurePoint(stat.date);
    monthEntry.whatsup += stat.whatsup;
  });

  if (dailyBuckets) {
    return dailyBuckets.map((bucket) => bucket.point);
  }

  let monthRange: Date[];

  if (body.startDate && body.endDate) {
    monthRange = buildMonthRange(
      new Date(`${body.startDate}T00:00:00.000Z`),
      new Date(`${body.endDate}T23:59:59.999Z`),
    );
  } else {
    const dates = [
      ...bookings.map((booking) => booking.createdAt),
      ...listingStatistics.map((stat) => stat.date),
    ].sort((a, b) => a.getTime() - b.getTime());

    const firstDate = dates[0];
    const lastDate = dates[dates.length - 1];

    if (firstDate && lastDate) {
      monthRange = buildMonthRange(firstDate, lastDate);
    } else {
      monthRange = [getMonthStart(new Date())];
    }
  }

  return monthRange.map((monthDate) => {
    const monthKey = getMonthKey(monthDate);
    return (
      monthMap.get(monthKey) ?? {
        month: monthKey,
        label: getMonthLabel(monthDate),
        submits: 0,
        bookings: 0,
        whatsup: 0,
        revenue: 0,
      }
    );
  });
}
