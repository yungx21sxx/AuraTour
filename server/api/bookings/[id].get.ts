import { prisma } from '#server/db/prisma';
import { hasRequiredScopes, SCOPES } from '#shared/auth/scopes';
import type { BookingAdminDetailResponse } from '#shared/types/response/booking.response';
import type { ListingSourceType } from '#shared/types/response/listing.response';
import type { Prisma } from '~~/prisma/generated/client';

const REQUIRED_SCOPES = [SCOPES.ADMIN, SCOPES.MANAGER] as const;

function readChildrenAges(value: Prisma.JsonValue | null): number[] {
  const source = typeof value === 'string' ? parseJsonArray(value) : value;
  if (!Array.isArray(source)) return [];

  return source.filter((item): item is number => typeof item === 'number' && Number.isFinite(item));
}

function parseJsonArray(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export default defineEventHandler(async (event): Promise<BookingAdminDetailResponse> => {
  const actor = event.context.user;

  if (!actor) {
    throw createError({ statusCode: 401, statusMessage: 'Unauthorized: User not found' });
  }

  if (!hasRequiredScopes(REQUIRED_SCOPES, actor)) {
    throw createError({ statusCode: 403, statusMessage: 'Forbidden: Access is denied' });
  }

  const bookingId = Number.parseInt(getRouterParam(event, 'id') ?? '', 10);
  if (!Number.isFinite(bookingId) || bookingId <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректный ID бронирования' });
  }

  const booking = await prisma.booking.findUnique({
    where: { id: bookingId },
    include: {
      guests: {
        select: {
          name: true,
          surname: true,
          patronymic: true,
        },
      },
      aleanBookingPacket: true,
      listing: {
        select: {
          id: true,
          title: true,
          CID: true,
          sourceType: true,
          address: true,
          city: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  if (!booking) {
    throw createError({ statusCode: 404, statusMessage: 'Бронирование не найдено' });
  }

  return {
    id: booking.id,
    status: booking.status,
    sourceType: booking.sourceType,
    checkIn: booking.checkIn.toISOString(),
    checkOut: booking.checkOut.toISOString(),
    nightsCount: booking.nightsCount,
    userName: booking.userName,
    userSurname: booking.userSurname,
    userPatronymic: booking.userPatronymic ?? null,
    userPhone: booking.userPhone,
    userEmail: booking.userEmail ?? null,
    adults: booking.adults,
    childrens: booking.childrens,
    childrenAges: readChildrenAges(booking.childrenAges),
    comment: booking.comment ?? null,
    transfer: booking.transfer,
    transferComment: booking.transferComment ?? null,
    totalPrice: booking.totalPrice,
    prepay: booking.prepay,
    userId: booking.userId,
    listingId: booking.listingId,
    roomId: booking.roomId,
    aleanRoomId: booking.aleanRoomId,
    guests: booking.guests.map((guest) => ({
      name: guest.name,
      surname: guest.surname,
      patronymic: guest.patronymic ?? null,
    })),
    aleanBookingPacket: booking.aleanBookingPacket
      ? {
          packetName: booking.aleanBookingPacket.packetName,
          placingName: booking.aleanBookingPacket.placingName,
          totalPrice: booking.aleanBookingPacket.totalPrice,
          dailyPrice: booking.aleanBookingPacket.dailyPrice,
          nightsCount: booking.aleanBookingPacket.nightsCount,
        }
      : null,
    listing: {
      id: booking.listing.id,
      title: booking.listing.title,
      CID: booking.listing.CID,
      sourceType: booking.listing.sourceType as ListingSourceType,
      address: booking.listing.address,
      city: booking.listing.city.name,
    },
  };
});
