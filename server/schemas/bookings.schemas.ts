import { z } from 'zod'

const guestSchema = z.object({
  name: z.string().min(2, 'Имя обязательно для заполнения'),
  surname: z.string(),
  patronymic: z.string().nullable().optional()
})

// amount: number
// totalPrice: number
// nightsCount: number
// dailyPrice: number
// placingName: string
// packetName: string

const aleanBookingPacketSchema = z.object({
  totalPrice: z.number(),
  nightsCount: z.number(),
  dailyPrice: z.number(),
  placingName: z.string(),
  packetName: z.string()
})

export const bookingSchema = z.object({
  userName: z.string().min(2, 'Имя обязательно для заполнения'),
  status: z.enum([
    'PENDING',
    'CONFIRMED',
    'CANCELLED',
    'COMPLETED'
  ]).optional(),
  userSurname: z.string(),
  userPatronymic: z.string().nullable().optional(),
  userPhone: z.string().min(1, 'Телефон обязателен для заполнения'),
  userEmail: z.string().email('Некорректный email').optional(),
  checkIn: z.string().refine(date => !isNaN(Date.parse(date)), {
    message: 'Некорректная дата заезда'
  }),
  checkOut: z.string().refine(date => !isNaN(Date.parse(date)), {
    message: 'Некорректная дата выезда'
  }),
  childrenAges: z.array(z.number()).nullable().optional(),
  aleanRoomId: z.number().int().nullable().optional(),
  adults: z.number().int().min(1, 'Количество взрослых должно быть не менее 1'),
  childrens: z.number().int().nonnegative().optional(),
  comment: z.string().optional(),
  transfer: z.boolean().optional(),
  transferComment: z.string().optional(),
  totalPrice: z.number().int().positive('Общая стоимость должна быть положительным числом'),
  prepay: z.number().int().nonnegative('Предоплата не может быть отрицательной'),
  nightsCount: z.number().int(),
  listingId: z.number().int().positive('ID объекта должен быть положительным числом'),
  roomId: z.number().int().nullable().optional(),
  userId: z.number().nullable().optional(),
  isUserCreated: z.boolean().optional(),
  bonusApplied: z.boolean(),
  bonusAppliedCount: z.number().optional(),
  totalPriceWithBonus: z.number().nonnegative().optional(),
  prepayWithBonus: z.number().nonnegative().optional(),
  guests: z.array(guestSchema).optional().nullable(),
  aleanBookingPacket: aleanBookingPacketSchema.optional().nullable()
})

export const bookingUpdateSchema = z.object({
  userName: z.string().min(2, 'Имя обязательно для заполнения'),
  userSurname: z.string(),
  userPatronymic: z.string().nullable().optional(),
  userEmail: z.string().email('Некорректный email').optional(),
  userPhone: z.string().min(1, 'Телефон обязателен для заполнения'),
  listingId: z.number().int().positive(),
  roomId: z.number().int().nullable().optional(),
  status: z.enum([
    'PENDING',
    'CONFIRMED',
    'CANCELLED',
    'COMPLETED'
  ]).optional(),
  // Другие поля, которые можно редактировать
  checkIn: z
    .string()
    .refine(date => !isNaN(Date.parse(date)), {
      message: 'Некорректная дата заезда'
    })
    .optional(),
  checkOut: z
    .string()
    .refine(date => !isNaN(Date.parse(date)), {
      message: 'Некорректная дата выезда'
    })
    .optional(),
  adults: z.number().int().min(1).optional(),
  childrens: z.number().int().nonnegative().optional(),
  comment: z.string().optional(),
  transfer: z.boolean().optional(),
  transferComment: z.string().optional(),
  totalPrice: z.number().int().positive().optional(),
  prepay: z.number().int().nonnegative().optional(),
  userId: z.number().nullable().optional(),
  bonusApplied: z.boolean(),
  bonusAppliedCount: z.number().optional(),
  totalPriceWithBonus: z.number().nonnegative().optional(),
  prepayWithBonus: z.number().nonnegative().optional(),
  nightsCount: z.number().int()
})
