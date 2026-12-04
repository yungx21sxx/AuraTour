import { getListingReviewsPage } from '#server/modules/listing/reviews'

function readPage(value: unknown) {
  const raw = Array.isArray(value)
    ? value[0]
    : value
  const page = typeof raw === 'string'
    ? Number.parseInt(raw, 10)
    : 1

  return Number.isFinite(page) && page > 0
    ? page
    : 1
}

function readListingId(event: Parameters<typeof getRouterParam>[0]) {
  const id = Number(getRouterParam(event, 'id'))

  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректный идентификатор объекта'
    })
  }

  return id
}

export default defineEventHandler(async (event) => {
  const userId = event.context.user?.id
  const result = await getListingReviewsPage(
    readListingId(event),
    readPage(getQuery(event).page),
    typeof userId === 'number'
      ? userId
      : null
  )

  if (!result) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Объект не найден'
    })
  }

  return result
})
