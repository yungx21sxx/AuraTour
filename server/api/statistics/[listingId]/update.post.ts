import { prisma } from '#server/db/prisma'
import { upsertListingStatistic } from '#server/modules/statistics'

interface UpdateStatisticsBody {
  metric: 'views' | 'likes' | 'favorites' | 'bookings' | 'revenue' | 'submits' | 'whatsup'
  value: number
}

export default defineEventHandler(async (event) => {
  const listingId = Number(event.context.params?.listingId)

  if (!listingId || isNaN(listingId)) {
    return sendError(event, createError({ statusCode: 400, statusMessage: 'Invalid listing ID' }))
  }

  // Проверяем, существует ли Listing с данным listingId
  const listing = await prisma.listing.findUnique({
    where: { id: listingId }
  })

  if (!listing) {
    return sendError(event, createError({ statusCode: 404, statusMessage: 'Listing not found' }))
  }

  // Получаем данные из тела запроса
  const body = await readBody<UpdateStatisticsBody>(event)
  const { metric, value } = body

  if (
    !metric
    || ![
      'views',
      'likes',
      'favorites',
      'bookings',
      'revenue',
      'submits',
      'whatsup'
    ].includes(
      metric
    )
    || typeof value !== 'number'
  ) {
    return sendError(
      event,
      createError({ statusCode: 400, statusMessage: 'Invalid metric or value' })
    )
  }

  // Получаем текущую дату (без времени)

  try {
    // Обновляем или создаем запись статистики
    const statistic = await upsertListingStatistic(listingId, metric, value)

    return {
      data: statistic
    }
  } catch (error: unknown) {
    return sendError(
      event,
      error instanceof Error
        ? error
        : createError({ statusCode: 500, statusMessage: 'Unknown error' })
    )
  }
})
