import { reviewSchema } from '#server/schemas/reviews.schemas';
import { prisma } from '#server/service/prisma.service';
import type { H3Event } from 'h3';
import { createError, defineEventHandler } from 'h3';
import { z } from 'zod';

const reviewUpdateSchema = reviewSchema.partial();

export default defineEventHandler(async (event: H3Event) => {
  try {
    const id = Number(event.context.params?.reviewId);
    const body = await readBody(event);
    const parsedData = reviewUpdateSchema.parse(body);

    const user = event.context.user;
    const isAdminOrManager = user?.role === 'ADMIN' || user?.role === 'MANAGER';

    const existingReview = await prisma.review.findUnique({ where: { id } });

    if (!existingReview) {
      return createError({ statusCode: 404, message: 'Отзыв не найден' });
    }

    if (!isAdminOrManager && existingReview.userId !== user.id) {
      return createError({ statusCode: 403, message: 'Доступ запрещен' });
    }

    const dataToUpdate: any = {
      ...parsedData,
    };

    // Запрещаем изменять определенные поля
    if (!isAdminOrManager) {
      delete dataToUpdate.isAdminCreated;
      delete dataToUpdate.userId;
    }

    const updatedReview = await prisma.review.update({
      where: { id },
      data: dataToUpdate,
    });

    return { success: true, review: updatedReview };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false,
        errors: error.issues.map((e) => e.message),
      };
    } else if (
      error &&
      typeof error === 'object' &&
      'statusCode' in error &&
      typeof error.statusCode === 'number'
    ) {
      // Обработка ошибок, созданных с помощью createError
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Произошла ошибка на сервере',
        statusCode: error.statusCode,
      };
    } else {
      return {
        success: false,
        message: 'Произошла ошибка на сервере',
      };
    }
  }
});
