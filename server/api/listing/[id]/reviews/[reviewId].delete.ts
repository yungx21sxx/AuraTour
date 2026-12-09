import { deleteListingReview } from '#server/modules/listing/reviews'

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
      statusMessage: 'Войдите, чтобы удалить отзыв'
    })
  }

  const result = await deleteListingReview(
    readId(getRouterParam(event, 'id'), 'Некорректный идентификатор объекта'),
    readId(getRouterParam(event, 'reviewId'), 'Некорректный идентификатор отзыва'),
    user
  )

  if (!result) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Отзыв не найден'
    })
  }

  return result
})
