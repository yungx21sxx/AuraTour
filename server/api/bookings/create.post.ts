import { z } from 'zod';
import { Prisma } from '~~/prisma/generated/client';
import type { BookingCreateDTO } from '#shared/types/dto/booking.dto';
import { createBookingFromDto } from '#server/service/booking-create.service';

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody<BookingCreateDTO>(event);
    return await createBookingFromDto(body, event.context.user || null);
  } catch (error) {
    console.error(error);

    // Обработка ошибок валидации Zod
    if (error instanceof z.ZodError) {
      const validationErrors = error.issues.map((err) => ({
        field: err.path.join('.'),
        message: err.message,
      }));
      return sendError(
        event,
        createError({
          statusCode: 400,
          statusMessage: 'Ошибка валидации',
          data: validationErrors,
        }),
      );
    }

    // Обработка ошибок Prisma
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        const target = error.meta?.target;
        return sendError(
          event,
          createError({
            statusCode: 400,
            statusMessage: `Уникальное ограничение нарушено для полей: ${target}`,
          }),
        );
      }
    }

    return sendError(
      event,
      createError({
        statusCode:
          error instanceof Error && 'statusCode' in error && typeof error.statusCode === 'number'
            ? error.statusCode
            : 500,
        statusMessage:
          error instanceof Error &&
          'statusMessage' in error &&
          typeof error.statusMessage === 'string'
            ? error.statusMessage
            : 'Внутренняя ошибка сервера',
      }),
    );
  }
});
