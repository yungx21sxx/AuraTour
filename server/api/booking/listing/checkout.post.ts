import { z } from 'zod';
import type { BookingCreateDTO } from '#shared/types/dto/booking.dto';
import { calculateManualBookingPrice, createBookingFromDto } from '#server/modules/booking';

const guestSchema = z.object({
  name: z.string().trim().min(1),
  surname: z.string().trim().min(1),
  patronymic: z.string().trim().nullable().optional(),
});

const checkoutListingBookingSchema = z.object({
  listingId: z.number().int().positive(),
  roomId: z.number().int().positive().nullable().optional(),
  checkIn: z.string().min(1),
  checkOut: z.string().min(1),
  adults: z.number().int().positive(),
  childrenAges: z.array(z.number().int().min(0)).default([]),
  userName: z.string().trim().min(1),
  userSurname: z.string().trim().min(1),
  userPatronymic: z.string().trim().nullable().optional(),
  userPhone: z.string().trim().min(1),
  userEmail: z.string().trim().optional().or(z.literal('')),
  comment: z.string().default(''),
  transfer: z.boolean().default(false),
  transferComment: z.string().default(''),
  guests: z.array(guestSchema).optional(),
});

export default defineEventHandler(async (event) => {
  const body = await readBody(event);
  const parsed = checkoutListingBookingSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные данные бронирования',
      data: parsed.error.issues,
    });
  }

  const priceResult = await calculateManualBookingPrice({
    listingId: parsed.data.listingId,
    roomId: parsed.data.roomId,
    checkIn: parsed.data.checkIn,
    checkOut: parsed.data.checkOut,
    adults: parsed.data.adults,
    childrenAges: parsed.data.childrenAges,
  });

  const bookingDto: BookingCreateDTO = {
    status: 'PENDING',
    isUserCreated: true,
    checkIn: parsed.data.checkIn as unknown as Date,
    checkOut: parsed.data.checkOut as unknown as Date,
    adults: parsed.data.adults,
    childrens: parsed.data.childrenAges.length,
    childrenAges: parsed.data.childrenAges,
    userName: parsed.data.userName,
    userSurname: parsed.data.userSurname,
    userPatronymic: parsed.data.userPatronymic || null,
    userPhone: parsed.data.userPhone,
    userEmail: parsed.data.userEmail || undefined,
    comment: parsed.data.comment,
    transfer: parsed.data.transfer,
    transferComment: parsed.data.transferComment,
    listingId: parsed.data.listingId,
    roomId: parsed.data.roomId ?? null,
    userId: event.context.user?.id || null,
    totalPrice: priceResult.price.totalPrice,
    prepay: priceResult.price.prepay,
    nightsCount: priceResult.price.nightsCount,
    prepayWithBonus: priceResult.price.prepay,
    totalPriceWithBonus: priceResult.price.totalPrice,
    guests: parsed.data.guests,
  };

  return await createBookingFromDto(bookingDto, event.context.user || null);
});
