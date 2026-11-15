import { prisma } from '#server/db/prisma';
import type {
  UserActivityStats,
  UserAnalyticsMonth,
  UserAnalyticsResponse,
  UserManagerKpi,
} from '#shared/types/response/user-analytics.response';
import { BookingStatus, UserRole, type Prisma } from '~~/prisma/generated/client';

const CONFIRMED_STATUSES = new Set<string>([BookingStatus.CONFIRMED, BookingStatus.COMPLETED]);
const ACTIVE_STATUSES = new Set<string>([BookingStatus.PENDING, BookingStatus.CONFIRMED]);
const MONTHS_IN_KPI = 6;

const STAFF_ROLES = [UserRole.ADMIN, UserRole.MANAGER];
const COMMISSION_RATE = 0.1;

const bookingSelect = {
  status: true,
  totalPrice: true,
  nightsCount: true,
  checkIn: true,
  createdAt: true,
} satisfies Prisma.BookingSelect;

type BookingSnapshot = Prisma.BookingGetPayload<{ select: typeof bookingSelect }>;

function startOfToday() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function rate(part: number, total: number) {
  if (total === 0) {
    return null;
  }

  return Math.round((part / total) * 100);
}

function summarize(bookings: BookingSnapshot[]): UserActivityStats {
  const today = startOfToday();
  let confirmedBookingsCount = 0;
  let confirmedBookingsSum = 0;
  let nightsCount = 0;
  let pendingCount = 0;
  let cancelledCount = 0;
  let upcomingCount = 0;
  let lastBookingAt: Date | null = null;
  let nextCheckIn: Date | null = null;

  for (const booking of bookings) {
    if (!lastBookingAt || booking.createdAt > lastBookingAt) {
      lastBookingAt = booking.createdAt;
    }

    if (CONFIRMED_STATUSES.has(booking.status)) {
      confirmedBookingsCount += 1;
      confirmedBookingsSum += booking.totalPrice || 0;
      nightsCount += booking.nightsCount || 0;
    } else if (booking.status === BookingStatus.PENDING) {
      pendingCount += 1;
    } else if (booking.status === BookingStatus.CANCELLED) {
      cancelledCount += 1;
    }

    if (ACTIVE_STATUSES.has(booking.status) && booking.checkIn >= today) {
      upcomingCount += 1;
      if (!nextCheckIn || booking.checkIn < nextCheckIn) {
        nextCheckIn = booking.checkIn;
      }
    }
  }

  return {
    bookingsCount: bookings.length,
    confirmedBookingsCount,
    confirmedBookingsSum,
    nightsCount,
    averageCheck: confirmedBookingsCount
      ? Math.round(confirmedBookingsSum / confirmedBookingsCount)
      : 0,
    pendingCount,
    cancelledCount,
    upcomingCount,
    nextCheckIn: nextCheckIn?.toISOString() ?? null,
    lastBookingAt: lastBookingAt?.toISOString() ?? null,
    conversionRate: rate(confirmedBookingsCount, bookings.length),
    cancellationRate: rate(cancelledCount, bookings.length),
  };
}

function buildMonths(bookings: BookingSnapshot[]): UserAnalyticsMonth[] {
  const monthLabels = [
    'янв',
    'фев',
    'мар',
    'апр',
    'май',
    'июн',
    'июл',
    'авг',
    'сен',
    'окт',
    'ноя',
    'дек',
  ];
  const now = new Date();
  const buckets = Array.from({ length: MONTHS_IN_KPI }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (MONTHS_IN_KPI - 1 - index), 1);

    return {
      key: `${date.getFullYear()}-${date.getMonth()}`,
      label: monthLabels[date.getMonth()] ?? '',
      confirmedSum: 0,
      confirmedCount: 0,
      profit: 0,
    };
  });
  const bucketIndex = new Map(buckets.map((bucket, index) => [bucket.key, index]));

  for (const booking of bookings) {
    if (!CONFIRMED_STATUSES.has(booking.status)) {
      continue;
    }

    const key = `${booking.createdAt.getFullYear()}-${booking.createdAt.getMonth()}`;
    const index = bucketIndex.get(key);
    if (index == null) {
      continue;
    }

    const bucket = buckets[index];
    if (!bucket) {
      continue;
    }

    bucket.confirmedSum += booking.totalPrice || 0;
    bucket.confirmedCount += 1;
    bucket.profit =
      Math.round((bucket.profit + (booking.totalPrice || 0) * COMMISSION_RATE) * 100) / 100;
  }

  return buckets.map(({ label, confirmedSum, confirmedCount, profit }) => ({
    label,
    confirmedSum,
    confirmedCount,
    profit,
  }));
}

function buildManagerKpi(
  bookings: BookingSnapshot[],
  listingsCount: number,
  teamProcessedCount: number,
): UserManagerKpi {
  const summary = summarize(bookings);
  const processed = bookings.filter((booking) => booking.status === BookingStatus.CONFIRMED);
  const months = buildMonths(processed);
  const currentMonth = months[months.length - 1];
  const previousMonth = months[months.length - 2];
  const processedCount = processed.length;
  const turnover = processed.reduce((sum, booking) => sum + (booking.totalPrice || 0), 0);
  const nightsCount = processed.reduce((sum, booking) => sum + (booking.nightsCount || 0), 0);
  const profit =
    Math.round(
      processed.reduce((sum, booking) => sum + (booking.totalPrice || 0) * COMMISSION_RATE, 0) *
        100,
    ) / 100;

  return {
    ...summary,
    confirmedBookingsCount: processedCount,
    confirmedBookingsSum: turnover,
    nightsCount,
    averageCheck: processedCount ? Math.round(turnover / processedCount) : 0,
    conversionRate: rate(processedCount, bookings.length),
    listingsCount,
    processedCount,
    teamShareRate: rate(processedCount, teamProcessedCount),
    profit,
    currentMonthSum: currentMonth?.confirmedSum ?? 0,
    previousMonthSum: previousMonth?.confirmedSum ?? 0,
    currentMonthProfit: currentMonth?.profit ?? 0,
    previousMonthProfit: previousMonth?.profit ?? 0,
    months,
  };
}

export default defineEventHandler(async (event): Promise<UserAnalyticsResponse> => {
  const actor = event.context.user;

  if (!actor) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Нужна авторизация',
    });
  }

  if (actor.role !== 'ADMIN') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Недостаточно прав',
    });
  }

  const userId = Number.parseInt(event.context.params?.userId ?? '', 10);

  if (!Number.isFinite(userId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректный ID пользователя',
    });
  }

  const [
    user,
    guestBookings,
    ownerListingsCount,
    managerListingsCount,
    managedBookings,
    ownerBookings,
    teamProcessedCount,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    }),
    prisma.booking.findMany({
      where: { userId },
      select: bookingSelect,
    }),
    prisma.listing.count({
      where: { ownerId: userId },
    }),
    prisma.listing.count({
      where: { managerId: userId },
    }),
    prisma.booking.findMany({
      where: { managerId: userId },
      select: bookingSelect,
    }),
    prisma.booking.findMany({
      where: {
        listing: {
          ownerId: userId,
        },
      },
      select: bookingSelect,
    }),
    prisma.booking.count({
      where: {
        status: BookingStatus.CONFIRMED,
        managedBy: { role: { in: STAFF_ROLES } },
      },
    }),
  ]);

  if (!user) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Пользователь не найден',
    });
  }

  const ownerSummary = summarize(ownerBookings);

  return {
    guest: summarize(guestBookings),
    owner:
      user.role === 'LANDLORD' || ownerListingsCount > 0
        ? {
            listingsCount: ownerListingsCount,
            bookingsCount: ownerSummary.bookingsCount,
            confirmedBookingsCount: ownerSummary.confirmedBookingsCount,
            confirmedBookingsSum: ownerSummary.confirmedBookingsSum,
            averageCheck: ownerSummary.averageCheck,
            profit: Math.round(ownerSummary.confirmedBookingsSum * COMMISSION_RATE * 100) / 100,
          }
        : null,
    managerKpi:
      user.role === UserRole.ADMIN || user.role === UserRole.MANAGER
        ? buildManagerKpi(managedBookings, managerListingsCount, teamProcessedCount)
        : null,
  };
});
