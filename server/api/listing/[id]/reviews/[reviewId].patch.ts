import { z } from 'zod'
import { updateListingReview } from '#server/modules/listing/reviews'

const bodySchema = z.object({
  text: z.string().trim().min(1, 'Напишите текст отзыва').max(5000),
  rating: z.number().min(0.5).max(5).multipleOf(0.5).optional(),
  serviceLiked: z.boolean().optional(),
  firstName: z.string().trim().min(1).max(40).optional(),
  lastName: z.string().trim().min(1).max(40).optional(),
  reviewedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()
})

function readId(value: string | undefined, message: string) {
  const id = Number(value)

  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: message
    })
  }

  return id
}

export default defineEventHandler(async (event) => {
  const user = event.context.user

  if (!user) {
    throw createError({
      statusCode: 401,
      statusMessage: 'Войдите, чтобы изменить отзыв'
    })
  }

  const parsed = bodySchema.safeParse(await readBody(event))

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: parsed.error.issues[0]?.message ?? 'Проверьте поля отзыва'
    })
  }

  const result = await updateListingReview(
    readId(getRouterParam(event, 'id'), 'Некорректный идентификатор объекта'),
    readId(getRouterParam(event, 'reviewId'), 'Некорректный идентификатор отзыва'),
    user,
    parsed.data
  )

  if (!result) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Отзыв не найден'
    })
  }

  return result
})
