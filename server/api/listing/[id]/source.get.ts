import { prisma } from '#server/db/prisma'

export default defineEventHandler(async (event) => {
  const id = Number(getRouterParam(event, 'id'))

  if (!Number.isInteger(id)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректный id объекта'
    })
  }

  const listing = await prisma.listing.findUnique({
    where: { id },
    select: {
      id: true,
      sourceType: true,
      CID: true
    }
  })

  if (!listing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Объект не найден'
    })
  }

  return listing
})
