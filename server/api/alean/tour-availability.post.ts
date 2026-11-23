import { z } from 'zod';
import { getAleanTourAvailabilityWithRetry } from '#server/modules/alean';

const tourAvailabilitySchema = z.object({
  hotelCID: z.string().trim().min(1),
  departCityCid: z.string().trim().min(1),
  checkInDate: z.string().trim().min(1),
  checkOutDate: z.string().trim().min(1),
  adults: z.number().int().positive(),
  childrenAges: z.array(z.number().int().min(0)).default([]),
});

export default defineEventHandler(async (event) => {
  const parsed = tourAvailabilitySchema.safeParse(await readBody(event));

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные параметры тура',
      data: parsed.error.issues,
    });
  }

  try {
    return await getAleanTourAvailabilityWithRetry(parsed.data);
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) {
      throw error;
    }

    console.error('Не удалось получить тур:', error);
    throw createError({
      statusCode: 502,
      statusMessage: 'Не удалось получить тур Алеан',
    });
  }
});
