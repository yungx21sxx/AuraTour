import type { BookingCreateDTO } from '#shared/types/dto/booking.dto'
import { z } from 'zod'
import { Prisma } from '~~/prisma/generated/client'
import { prisma } from '#server/db/prisma'
import { toPublicError } from '#server/modules/booking/publicError'
import { upsertListingStatistic } from '#server/modules/statistics'

export default defineEventHandler(async (event) => {
  try {
    const bookingIdParam = event.context.params?.bookingId
    const bookingId = Number.parseInt(bookingIdParam ?? '', 10)

    if (isNaN(bookingId)) {
      throw createError({ statusCode: 400, statusMessage: 'Некорректный ID бронирования' })
    }

    const body = await readBody<BookingCreateDTO>(event)

    const {
      userName,
      userPhone,
      userSurname,
      userPatronymic,
      userEmail,
      listingId,
      roomId,
      status,
      checkIn,
      checkOut,
      adults,
      childrens,
      comment,
      transfer,
      transferComment,
      totalPrice,
      prepay,
      userId = null,
      bonusApplied,
      bonusAppliedCount,
      prepayWithBonus,
      totalPriceWithBonus,
      nightsCount,
      childrenAges,
      aleanRoomId,
      aleanBookingPacket,
      guests
    } = body

    // Получаем текущее бронирование
    const currentBooking = await prisma.booking.findUnique({
      where: { id: bookingId },
      include: { user: true, aleanBookingPacket: true }
    })

    const listing = await prisma.listing.findUnique({
      where: { id: listingId },
      include: {
        manager: true,
        manualListingData: {
          include: {
            rooms: true
          }
        }
      }
    })
    if (!listing) {
      throw createError({ statusCode: 404, statusMessage: 'Объект не найден' })
    }

    if (!currentBooking) {
      throw createError({ statusCode: 404, statusMessage: 'Бронирование не найдено' })
    }

    if (userEmail && userEmail.length > 1) {
      const userFromDB = await prisma.user.findUnique({
        where: {
          email: userEmail
        }
      })
      if (!userFromDB) {
        await prisma.user.create({
          data: {
            email: userEmail,
            name: userName,
            surname: userSurname,
            patronymic: userPatronymic?.trim() || null,
            phone: userPhone
          }
        })
      }
    }

    const booking = await prisma.booking.update({
      where: { id: bookingId },
      data: {
        userName,
        userPhone,
        userSurname,
        userPatronymic: userPatronymic?.trim() || null,
        ...('userEmail' in body
          ? { userEmail: userEmail || null }
          : {}),
        listingId,
        roomId,
        ...('aleanRoomId' in body
          ? { aleanRoomId: aleanRoomId ?? null }
          : {}),
        status,
        checkIn: checkIn
          ? new Date(checkIn)
          : undefined,
        checkOut: checkOut
          ? new Date(checkOut)
          : undefined,
        adults,
        childrens,
        comment,
        transfer,
        transferComment,
        childrenAges,
        totalPrice,
        prepay,
        bonusApplied,
        bonusAppliedCount,
        prepayWithBonus,
        totalPriceWithBonus,
        nightsCount,
        userId,
        ...(Array.isArray(guests)
          ? {
              guests: {
                deleteMany: {},
                create: guests
                  .filter(guest => guest.name?.trim() && guest.surname?.trim())
                  .map(guest => ({
                    name: guest.name.trim(),
                    surname: guest.surname.trim(),
                    patronymic: guest.patronymic?.trim() || null
                  }))
              }
            }
          : {}),
        ...(aleanBookingPacket
          ? {
              aleanBookingPacket: {
                upsert: {
                  create: {
                    totalPrice: aleanBookingPacket.totalPrice,
                    nightsCount: aleanBookingPacket.nightsCount,
                    dailyPrice: aleanBookingPacket.dailyPrice,
                    placingName: aleanBookingPacket.placingName,
                    packetName: aleanBookingPacket.packetName.trim()
                  },
                  update: {
                    totalPrice: aleanBookingPacket.totalPrice,
                    nightsCount: aleanBookingPacket.nightsCount,
                    dailyPrice: aleanBookingPacket.dailyPrice,
                    placingName: aleanBookingPacket.placingName,
                    packetName: aleanBookingPacket.packetName.trim()
                  }
                }
              }
            }
          : aleanBookingPacket === null && currentBooking.aleanBookingPacket
            ? {
                aleanBookingPacket: { delete: true }
              }
            : {})
      },
      include: {
        managedBy: true,
        aleanBookingPacket: true,
        aleanPaymentInfo: true,
        user: true,
        room: true,
        aleanRoom: true,
        listing: {
          include: {
            manualListingData: true
          }
        },
        guests: true
      }
    })

    // if (currentBooking.status === 'PENDING' && status === 'CONFIRMED' && bonusApplied && booking.userId && bonusAppliedCount && userId) {
    //     await prisma.bonusTransaction.create({
    //         data: {
    //             userId: booking.userId,
    //             bookingId: booking.id,
    //             amount: bonusAppliedCount,
    //             description: `Списание бонусов за бронирование №${booking.id}.`,
    //         },
    //     });
    //     await prisma.user.update({
    //         where: { id: userId },
    //         data: {
    //             bonusPoints: {
    //                 decrement: bonusAppliedCount,
    //             },
    //         },
    //     });
    // }

    if (booking.status === 'CONFIRMED' && userEmail && userEmail.length > 1) {
      await sendBookingVoucherEmail(booking)
    }
    // Если статус изменился на 'COMPLETED', начисляем бонусы
    if (
      status === 'COMPLETED'
      && currentBooking.status !== 'COMPLETED'
      && booking.userId
      && !bonusApplied
      && userId
    ) {
      const revenue = Math.floor((booking.totalPrice || currentBooking.totalPrice) * 0.1)
      // Создаем запись о бонусной транзакции
      // await prisma.bonusTransaction.create({
      //     data: {
      //         userId: booking.userId,
      //         bookingId: booking.id,
      //         amount: bonusAmount,
      //         description: `Начисление бонусов за завершенное бронирование №${booking.id}`,
      //     },
      // });
      await upsertListingStatistic(listingId, 'bookings', 1)
      await upsertListingStatistic(listingId, 'revenue', revenue)

      // Обновляем бонусный счет пользователя
      // await prisma.user.update({
      //     where: { id: booking.userId },
      //     data: {
      //         bonusPoints: {
      //             increment: bonusAmount,
      //         },
      //     },
      // });
    }

    return {
      success: true,
      booking
    }
  } catch (error) {
    console.error(error)

    // Обработка ошибок валидации Zod
    if (error instanceof z.ZodError) {
      const validationErrors = error.issues.map(err => ({
        field: err.path.join('.'),
        message: err.message
      }))
      return sendError(
        event,
        createError({
          statusCode: 400,
          statusMessage: 'Ошибка валидации',
          data: validationErrors
        })
      )
    }

    // Обработка ошибок Prisma
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return sendError(
        event,
        createError({
          statusCode: 400,
          statusMessage: `Ошибка базы данных: ${error.message}`
        })
      )
    }

    return sendError(event, toPublicError(error))
  }
})
