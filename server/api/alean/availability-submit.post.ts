import { createError, defineEventHandler, readBody, sendError } from 'h3'
import { z } from 'zod'
import { prisma } from '#server/db/prisma'
import { upsertListingStatistic } from '#server/modules/statistics'

import { telegramService } from '#server/modules/telegram'

const bodySchema = z
  .object({
    userName: z.string().min(1),
    userPhone: z.string().min(1),
    listingId: z.coerce.number().int().positive(),
    checkIn: z.string().min(1),
    checkOut: z.string().min(1),
    adults: z.coerce.number().int().min(1),
    childrenAges: z.array(z.number()).optional().default([]),
    comment: z.string().optional().default('')
  })
  .refine(
    value =>
      !Number.isNaN(Date.parse(value.checkIn))
      && !Number.isNaN(Date.parse(value.checkOut))
      && new Date(value.checkOut) > new Date(value.checkIn),
    {
      message: 'Некорректные даты',
      path: ['checkOut']
    }
  )

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const data = bodySchema.parse(body)

    const listing = await prisma.listing.findUnique({
      where: { id: data.listingId },
      select: {
        id: true,
        title: true,
        CID: true,
        sourceType: true
      }
    })

    if (!listing) {
      throw createError({ statusCode: 404, statusMessage: 'Объект не найден' })
    }

    const admins = await prisma.user.findMany({
      where: {
        role: 'ADMIN',
        telegramId: { not: null }
      },
      select: { telegramId: true }
    })

    const adminIds = admins
      .map(admin => admin.telegramId)
      .filter((id): id is number => id !== null)

    if (adminIds.length > 0) {
      await telegramService.notifyAvailabilitySubmitAdmins(adminIds, data, listing)
    }
    await upsertListingStatistic(data.listingId, 'submits', 1)

    return { success: true }
  } catch (error) {
    console.error('Error in availability-submit POST handler:', error)
    if (error instanceof z.ZodError) {
      return sendError(
        event,
        createError({
          statusCode: 400,
          statusMessage: 'Ошибка валидации',
          data: error.issues
        })
      )
    }

    const apiError = error as { statusCode?: number, statusMessage?: string }
    return sendError(
      event,
      createError({
        statusCode: apiError.statusCode || 500,
        statusMessage: apiError.statusMessage || 'Внутренняя ошибка сервера'
      })
    )
  }
})
