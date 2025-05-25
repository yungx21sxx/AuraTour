import { prisma } from "#server/service/prisma.service"
import {z} from "zod";
import {bookingSchema} from "#server/schemas/bookings.schemas";
import {Prisma} from "@prisma/client";
import {upsertListingStatistic} from "#server/service/statistics.service";
import {v1} from "uuid"
import {sendBookingVoucherEmail} from "#server/utils/mail.utils";
import {telegramService} from "#server/service/telegram.service";
import { BookingCreateDTO } from "#/shared/types/dto/booking.dto";

export default defineEventHandler(async (event) => {
    try {
        const body = await readBody<BookingCreateDTO>(event);
        console.log(body)
        const {
            userName,
            userSurname,
            userPhone,
            checkIn,
            checkOut,
            userEmail,
            isUserCreated,
            adults,
            childrens = 0,
            comment,
            transfer = false,
            transferComment,
            totalPrice,
            prepay,
            listingId,
            aleanRoomId,
            roomId = null,
            userId = null,
            nightsCount,
            childrenAges,
            bonusApplied,
            bonusAppliedCount = 0,
            status = 'PENDING',
            totalPriceWithBonus = totalPrice,
            prepayWithBonus = prepay,
            guests,
            aleanBookingPacket,
        } = body;

        // function parseDateAsMsk(dateStr: String): Date {
        //     // '2025-05-15' → '2025-05-15T00:00:00+03:00'
        //     return new Date(`${dateStr}T00:00:00+03:00`);
        // }

        // Проверяем, что указан либо email, либо телефон
        if (!userPhone) {
            return createError({
                statusCode: 400,
                message: 'Необходимо указать телефон',
            });
        }

        const listing = await prisma.listing.findUnique({
            where: { id: listingId },
            include: {
                manager: true,
                manualListingData: {
                    select: {
                        rooms: true
                    }
                },
                aleanListingData: {
                    select: {
                        RoomCategoryList: true
                    }
                }
            }
        });

        if (!listing) {
            return createError({ statusCode: 404, message: 'Объект не найден' });
        }

        if (userId) {
            const user = await prisma.user.findUnique({
                where: {
                    id: userId
                }
            })
            if (!user) {
                return createError({ statusCode: 404, message: 'Пользователь не найден' });
            }
        }
        const managerId = listing.managerId;

        // Создание бронирования
        const bookingUUID = v1();
        const isAdminCreated = event.context.user && ['ADMIN', 'MANAGER'].includes(event.context.user.role);
        const isLandlordCreated = event.context.user && ['LANDLORD'].includes(event.context.user.role);
        let newUserId: null | number = null;

        if (userEmail && userEmail.length > 1) {
            const userFromDB = await prisma.user.findUnique({
                where: {
                    email: userEmail
                }
            })
            if (!userFromDB) {
                const createdUser = await prisma.user.create({
                    data: {
                        email: userEmail,
                        name: userName,
                        surname: userSurname,
                        phone: userPhone,
                    }
                })
                newUserId = createdUser.id
            }
        }

        const bookingCreateInput: Prisma.BookingCreateInput = {
            checkIn: new Date(checkIn),
            checkOut: new Date(checkOut),
            userName,
            userSurname,
            userPhone,
            userEmail,
            adults,
            childrens,
            childrenAges: JSON.stringify(childrenAges),
            isUserCreated: isUserCreated ? true : false,
            comment,
            transfer,
            transferComment,
            totalPrice,
            prepay,
            listing: {
                connect: {
                    id: listingId,
                }
            },
            isLandlordCreated,
            sourceType: listing.sourceType,
            uuid: bookingUUID,
            nightsCount,
            bonusApplied,
            bonusAppliedCount: 0,
            isAdminCreated,
            status: isLandlordCreated ? 'CONFIRMED' : status,
            prepayWithBonus,
            totalPriceWithBonus,
        }

        if (guests && Array.isArray(guests) && guests.length > 0) {
            bookingCreateInput.guests = {
                create: guests.map(g => ({
                    name: g.name,
                    surname: g.surname,
                })),
            };
        }

        if (userId || newUserId) {
            bookingCreateInput.user = {
                connect: {
                    id: userId ? userId : newUserId,
                },
            };
        }

        if (managerId) {
            bookingCreateInput.managedBy = {
                connect: {
                    id: managerId,
                },
            }
        }

// Добавляем пакет Алеан, если есть
        if (aleanBookingPacket) {
            bookingCreateInput.aleanBookingPacket = {
                create: {
                    amount: aleanBookingPacket.amount,
                    totalPrice: aleanBookingPacket.totalPrice,
                    nightsCount: aleanBookingPacket.nightsCount,
                    dailyPrice: aleanBookingPacket.dailyPrice,
                    placingName: aleanBookingPacket.placingName,
                    packetName: aleanBookingPacket.packetName,
                },
            };
        }

        if (roomId) {
            bookingCreateInput.room = {
                connect: {
                    id: roomId,
                },
            };
        }

        if (aleanRoomId) {
            bookingCreateInput.aleanRoom = {
                connect: {
                    id: aleanRoomId,
                },
            };
        }
        // console.log(parseDateAsMsk(checkIn),parseDateAsMsk(checkOut) )
        const newBooking = await prisma.booking.create({
            data: bookingCreateInput,
            include: {
                room: true,
                aleanRoom: true,
                guests: true,
                aleanBookingPacket: true,
            }
        });

        console.log(newBooking)

        const getRoomName = () => {
            if (roomId && listing.manualListingData) {
                return listing.manualListingData.rooms.find((room) => room.id === roomId)?.name
            } else if (aleanRoomId && listing.aleanListingData) {
                return listing.aleanListingData.RoomCategoryList.find((room) => room.id === aleanRoomId)?.RoomCategoryName
            }
            return null;
        }
        if (newBooking.status === 'CONFIRMED' && userEmail && userEmail.length > 1) {
            await sendBookingVoucherEmail(userEmail, {
                id: newBooking.id,
                userName,
                status,
                userSurname,
                userPhone,
                userEmail,
                checkIn: new Date(checkIn),
                checkOut: new Date(checkOut),
                createdAt: new Date(),
                totalPrice,
                prepay,
                listingName: listing.title,
                roomName: getRoomName(),
                managerName: listing.manager?.name,
                managerPhone: listing.manager?.phone,
                nightsCount,
                adults,
                childrens: newBooking.childrens,
            })
            
        }

        // if (userId && status === 'CONFIRMED' && bonusApplied) {
        //     await prisma.bonusTransaction.create({
        //         data: {
        //             userId,
        //             bookingId: newBooking.id,
        //             amount: bonusAppliedCount,
        //             description: `Списание бонусов за бронирование №${newBooking.id}.`,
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

        await upsertListingStatistic(listingId, 'submits', 1)

        if (managerId && isUserCreated) {
            const admins = await prisma.user.findMany({
                where: {
                    role: 'ADMIN',
                }
            })
            const manager = await prisma.user.findUnique({
                where: {
                    id: managerId
                },
                select: {
                    telegramId: true,
                    name: true
                }
            })
            if (!manager) {
                throw createError({ statusCode: 404, message: 'Менеджер не найден' });
            }
            await telegramService.notifyBookingToManager(
                manager.telegramId,
                manager.name,
                admins.map((admin) => admin.telegramId).filter(i => i !== null),
                newBooking,
                listing
            );
        }


        return {
            success: true,
            uuid: bookingUUID
        };
    } catch (error) {
        console.error(error);

        // Обработка ошибок валидации Zod
        if (error instanceof z.ZodError) {
            const validationErrors = error.errors.map((err) => ({
                field: err.path.join('.'),
                message: err.message,
            }));
            return sendError(
                event,
                createError({
                    statusCode: 400,
                    statusMessage: 'Ошибка валидации',
                    data: validationErrors,
                })
            );
        }

        // Обработка ошибок Prisma
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
            if (error.code === 'P2002') {
                const target = error.meta?.target;
                return sendError(
                    event,
                    createError({
                        statusCode: 400,
                        statusMessage: `Уникальное ограничение нарушено для полей: ${target}`,
                    })
                );
            }
        }

        return sendError(
            event,
            createError({
                statusCode: error.statusCode || 500,
                statusMessage: error.statusMessage || 'Внутренняя ошибка сервера',
            })
        );
    }
});
