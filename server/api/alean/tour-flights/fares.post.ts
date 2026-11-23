import { z } from 'zod';
import { getAleanRoomFlightFares } from '#server/modules/alean/hotel/flight-catalog';

const faresSchema = z.object({
  hotelCID: z.string().trim().min(1),
  roomCategoryCid: z.string().trim().min(1),
  departCityCid: z.string().trim().min(1),
  checkInDate: z.string().trim().min(1),
  checkOutDate: z.string().trim().min(1),
  adults: z.number().int().positive(),
  childrenAges: z.array(z.number().int().min(0)).default([]),
  tourCid: z.string().trim().min(1).optional(),
  itineraryKey: z.string().trim().min(1),
});

export default defineEventHandler(async (event) => {
  const parsed = faresSchema.safeParse(await readBody(event));

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные параметры тарифов перелёта',
      data: parsed.error.issues,
    });
  }

  const { itineraryKey, ...params } = parsed.data;

  try {
    return await getAleanRoomFlightFares(params, itineraryKey);
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) {
      throw error;
    }

    console.error('Не удалось получить тарифы перелёта:', error);
    throw createError({
      statusCode: 502,
      statusMessage: 'Не удалось получить тарифы перелёта Алеан',
    });
  }
});
