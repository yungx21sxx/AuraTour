import { z } from 'zod';
import { calculateHotelBookingOffers } from '#server/modules/booking';

const calculateHotelBookingSchema = z.object({
  cid: z.string().trim().min(1),
  roomId: z.number().int().positive(),
  checkIn: z.string().min(1),
  checkOut: z.string().min(1),
  adults: z.number().int().positive(),
  childrenAges: z.array(z.number().int().min(0)).default([]),
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = calculateHotelBookingSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные параметры бронирования отеля',
      data: parsed.error.issues,
    });
  }

  try {
    return await calculateHotelBookingOffers(parsed.data);
  } catch (error) {
    if (error && typeof error === 'object' && 'statusCode' in error) {
      throw error;
    }

    throw createError({
      statusCode: 500,
      statusMessage: 'Отель не доступен на выбранные даты',
    });
  }
});
