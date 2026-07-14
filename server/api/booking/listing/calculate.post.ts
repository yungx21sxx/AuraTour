import { z } from 'zod';
import { calculateManualBookingPrice } from '#server/service/booking-pricing.service';

const calculateListingBookingSchema = z.object({
  listingId: z.number().int().positive(),
  roomId: z.number().int().positive().nullable().optional(),
  checkIn: z.string().min(1),
  checkOut: z.string().min(1),
  adults: z.number().int().positive(),
  childrenAges: z.array(z.number().int().min(0)).default([]),
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = calculateListingBookingSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные параметры бронирования',
      data: parsed.error.issues,
    });
  }

  return await calculateManualBookingPrice(parsed.data);
});
