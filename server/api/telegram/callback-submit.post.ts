import { prisma } from '#server/service/prisma.service';
import { telegramService } from '#server/service/telegram.service';
import { createError, defineEventHandler, readBody, sendError } from 'h3';
import { z } from 'zod';

const bodySchema = z.object({
  name: z.string().min(1),
  phone: z.string().min(1),
  question: z.string().optional().default(''),
});

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event);
    const data = bodySchema.parse(body);

    const admins = await prisma.user.findMany({
      where: { role: 'ADMIN', telegramId: { not: null } },
      select: { telegramId: true },
    });

    const adminIds = admins
      .map((admin) => admin.telegramId)
      .filter((id): id is number => id !== null);

    if (adminIds.length > 0) {
      await telegramService.notifyCallbackSubmitAdmins(adminIds, data);
    }

    return { success: true };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return sendError(
        event,
        createError({
          statusCode: 400,
          statusMessage: 'Ошибка валидации',
          data: error.errors,
        }),
      );
    }

    const apiError = error as { statusCode?: number; statusMessage?: string };
    return sendError(
      event,
      createError({
        statusCode: apiError.statusCode || 500,
        statusMessage: apiError.statusMessage || 'Внутренняя ошибка сервера',
      }),
    );
  }
});
