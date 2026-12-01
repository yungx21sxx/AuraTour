import { z } from 'zod';
import type { BookingCreateDTO } from '#shared/types/dto/booking.dto';
import { calculateHotelBookingOffers, createBookingFromDto } from '#server/modules/booking';

const guestSchema = z.object({
  name: z.string().trim().min(1),
  surname: z.string().trim().min(1),
  patronymic: z.string().trim().nullable().optional(),
});

const checkoutHotelBookingSchema = z.object({
  cid: z.string().trim().min(1),
  roomId: z.number().int().positive(),
  offerKey: z.string().trim().min(1),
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
  const parsed = checkoutHotelBookingSchema.safeParse(body);

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные данные бронирования отеля',
      data: parsed.error.issues,
    });
  }

  const calculation = await calculateHotelBookingOffers({
    cid: parsed.data.cid,
    roomId: parsed.data.roomId,
    checkIn: parsed.data.checkIn,
    checkOut: parsed.data.checkOut,
    adults: parsed.data.adults,
    childrenAges: parsed.data.childrenAges,
  });

  const selectedOffer = calculation.offers.find((offer) => offer.offerKey === parsed.data.offerKey);

  if (!selectedOffer) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Выбранный тариф больше недоступен. Обновите страницу бронирования.',
    });
  }

  if (!selectedOffer.packetName.trim()) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не удалось определить название пакета. Обновите страницу бронирования.',
    });
  }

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
    listingId: calculation.listingId,
    roomId: null,
    aleanRoomId: parsed.data.roomId,
    userId: event.context.user?.id || null,
    totalPrice: selectedOffer.totalPrice,
    prepay: 0,
    nightsCount: selectedOffer.nightsCount,
    prepayWithBonus: 0,
    totalPriceWithBonus: selectedOffer.totalPrice,
    guests: parsed.data.guests,
    aleanBookingPacket: {
      amount: 0,
      totalPrice: selectedOffer.totalPrice,
      nightsCount: selectedOffer.nightsCount,
      dailyPrice: selectedOffer.dailyPrice,
      placingName: selectedOffer.placingName,
      packetName: selectedOffer.packetName.trim(),
      packetId: '',
      roomPlacingId: '',
      available: null,
      confirmRequired: false,
      hotelOptionSpecial: null,
      services: [],
      mealServices: [],
    },
  };

  return await createBookingFromDto(bookingDto, event.context.user || null);
});
