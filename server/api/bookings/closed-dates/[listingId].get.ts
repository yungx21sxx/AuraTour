import { prisma } from '#server/service/prisma.service';
import type { CloseDatesResponse } from '#shared/types/response/booking.response';
import { createError, getRouterParam } from 'h3';

export default defineEventHandler(async (event): Promise<CloseDatesResponse[]> => {
  const listingIdParam =
    getRouterParam(event, 'listingId') ??
    event.path
      .split('/')
      .filter(Boolean)
      .at(-1);

  if (!listingIdParam) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Параметр listingId не указан',
    });
  }

  const parsedListingId = Number.parseInt(listingIdParam, 10);

  if (Number.isNaN(parsedListingId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректный формат listingId',
    });
  }

  try {
    const closedDates = await prisma.closedDates.findMany({
      where: {
        listingId: parsedListingId,
      },
      include: {
        room: {
          select: {
            name: true,
          },
        },
      },
    });
    return closedDates.map((i) => ({
      checkIn: i.checkIn,
      checkOut: i.checkOut,
      roomName: i?.room?.name || null,
      roomId: i.roomId ?? undefined,
      id: i.id,
      comment: i.comment ?? undefined,
      listingId: i.listingId,
      closedBy: i.closedBy as CloseDatesResponse['closedBy'],
    }));
  } catch (error) {
    console.error('Ошибка при выполнении запроса к базе данных:', error);
    throw createError({
      statusCode: 500,
      statusMessage: 'Внутренняя ошибка сервера',
    });
  }
});
