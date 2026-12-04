import { createError, defineEventHandler, getRouterParam, readBody } from 'h3'
import { z } from 'zod'
import { prisma } from '#server/db/prisma'
import { loadTourDetail } from './[id].get'

const touristSchema = z.object({
  id: z.number().int().positive(),
  lastName: z.string().trim().min(1),
  firstName: z.string().trim().min(1),
  middleName: z.string().trim().nullable(),
  lastNameLat: z.string().trim().min(1),
  firstNameLat: z.string().trim().min(1),
  middleNameLat: z.string().trim().nullable(),
  birthday: z.string().trim().min(1),
  gender: z.enum(['MALE', 'FEMALE']),
  documentType: z.enum(['PASSPORT', 'FOREIGN_PASSPORT', 'BIRTH_CERTIFICATE']),
  documentNumber: z.string().trim().min(1),
  documentIssuedAt: z.string().trim().min(1),
  documentCountry: z.string().trim().min(1),
  phone: z.string().trim().min(1)
})

const bodySchema = z.object({
  status: z.enum([
    'NOT_CONFIRMED',
    'PREPAID',
    'PAID',
    'CANCELLED'
  ]),
  userId: z.number().int().positive().nullable(),
  contactEmail: z.string().trim().email(),
  contactPhone: z.string().trim().min(1),
  tourists: z.array(touristSchema)
})

function parseLocalDate(value: string) {
  const date = new Date(`${value}T12:00:00`)

  if (Number.isNaN(date.getTime())) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректная дата' })
  }

  return date
}

export default defineEventHandler(async (event) => {
  const actor = event.context.user

  if (!actor || !['ADMIN', 'MANAGER'].includes(actor.role)) {
    throw createError({ statusCode: 403, statusMessage: 'Недостаточно прав' })
  }

  const id = Number.parseInt(getRouterParam(event, 'id') ?? '', 10)

  if (!Number.isInteger(id) || id <= 0) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректный номер заявки' })
  }

  const parsed = bodySchema.safeParse(await readBody(event))

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные данные заявки',
      data: parsed.error.issues
    })
  }

  const body = parsed.data
  const current = await prisma.aleanTourBooking.findUnique({
    where: { id },
    select: {
      tourists: {
        select: { id: true }
      }
    }
  })

  if (!current) {
    throw createError({ statusCode: 404, statusMessage: 'Заявка не найдена' })
  }

  const currentIds = current.tourists.map(tourist => tourist.id).sort((a, b) => a - b)
  const nextIds = body.tourists.map(tourist => tourist.id).sort((a, b) => a - b)
  const sameTourists
    = currentIds.length === nextIds.length && currentIds.every((item, index) => item === nextIds[index])

  if (!sameTourists) {
    throw createError({ statusCode: 400, statusMessage: 'Список туристов не совпадает с заявкой' })
  }

  if (body.userId) {
    const linked = await prisma.user.findUnique({
      where: { id: body.userId },
      select: { id: true }
    })

    if (!linked) {
      throw createError({ statusCode: 400, statusMessage: 'Пользователь не найден' })
    }
  }

  await prisma.$transaction([
    prisma.aleanTourBooking.update({
      where: { id },
      data: {
        status: body.status,
        userId: body.userId,
        contactEmail: body.contactEmail,
        contactPhone: body.contactPhone
      }
    }),
    ...body.tourists.map(tourist =>
      prisma.aleanTourBookingTourist.update({
        where: { id: tourist.id },
        data: {
          lastName: tourist.lastName,
          firstName: tourist.firstName,
          middleName: tourist.middleName || null,
          lastNameLat: tourist.lastNameLat,
          firstNameLat: tourist.firstNameLat,
          middleNameLat: tourist.middleNameLat || null,
          birthday: parseLocalDate(tourist.birthday),
          gender: tourist.gender,
          documentType: tourist.documentType,
          documentNumber: tourist.documentNumber,
          documentIssuedAt: parseLocalDate(tourist.documentIssuedAt),
          documentCountry: tourist.documentCountry,
          phone: tourist.phone
        }
      })
    )
  ])

  return loadTourDetail(id)
})
