import { z } from 'zod'
import { searchAleanRoomFlights } from '#server/modules/alean/hotel/flight-catalog'

const filtersSchema = z
  .object({
    departureCarriers: z.array(z.string()).default([]),
    arrivalCarriers: z.array(z.string()).default([]),
    baggage: z.enum(['any', 'included', 'none']).default('any'),
    refund: z.enum(['any', 'refundable', 'nonrefundable']).default('any'),
    departurePeriods: z.array(z.enum(['morning', 'day', 'evening'])).default([]),
    departureAirports: z.array(z.string()).default([]),
    arrivalAirports: z.array(z.string()).default([]),
    priceFrom: z.number().default(0),
    priceTo: z.number().default(0),
    sort: z.enum([
      'cheapest',
      'expensive',
      'earliest',
      'latest'
    ]).default('cheapest')
  })
  .optional()

const roomFlightsSchema = z.object({
  hotelCID: z.string().trim().min(1),
  roomCategoryCid: z.string().trim().min(1),
  departCityCid: z.string().trim().min(1),
  checkInDate: z.string().trim().min(1),
  checkOutDate: z.string().trim().min(1),
  adults: z.number().int().positive(),
  childrenAges: z.array(z.number().int().min(0)).default([]),
  tourCid: z.string().trim().min(1).optional(),
  filters: filtersSchema
})

export default defineEventHandler(async (event) => {
  const parsed = roomFlightsSchema.safeParse(await readBody(event))

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные параметры перелётов',
      data: parsed.error.issues
    })
  }

  const pageQuery = getQuery(event).page
  const parsedPage = typeof pageQuery === 'string'
    ? Number.parseInt(pageQuery, 10)
    : 1
  const { filters, ...params } = parsed.data

  try {
    return await searchAleanRoomFlights(params, filters ?? null, parsedPage)
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) {
      throw error
    }

    console.error('Не удалось получить перелёты:', error)
    throw createError({
      statusCode: 502,
      statusMessage: 'Не удалось получить перелёты Алеан'
    })
  }
})
