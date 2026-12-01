import { z } from 'zod';
import { createListingReview } from '#server/modules/listing/reviews';

const bodySchema = z.object({
  text: z.string().trim().min(1, 'Напишите текст отзыва').max(5000),
  rating: z.number().int().min(1).max(5).optional(),
  serviceLiked: z.boolean().optional(),
  userName: z.string().trim().min(1).max(80).optional(),
});

function readListingId(event: Parameters<typeof getRouterParam>[0]) {
  const id = Number(getRouterParam(event, 'id'));

  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректный идентификатор объекта',
    });
  }

  return id;
}

export default defineEventHandler(async (event) => {
  const user = event.context.user;

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Войдите, чтобы оставить отзыв',
    });
  }

  const parsed = bodySchema.safeParse(await readBody(event));

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message ?? 'Проверьте поля отзыва',
    });
  }

  const result = await createListingReview(readListingId(event), user, parsed.data);

  if (!result) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Объект не найден',
    });
  }

  return result;
});
