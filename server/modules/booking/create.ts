import { prisma } from '#server/db/prisma';
import { upsertListingStatistic } from '#server/modules/statistics';
import { telegramService } from '#server/modules/telegram';
import { sendBookingVoucherEmail } from '#server/utils/mail.utils';
import type { BookingCreateDTO } from '#shared/types/dto/booking.dto';
import type { Prisma } from '~~/prisma/generated/client';
import { v1 } from 'uuid';

interface EventActor {
  role: string;
}

export async function createBookingFromDto(body: BookingCreateDTO, actor?: EventActor | null) {
  const {
    userName,
    userSurname,
    userPatronymic = null,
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
    aleanRoomId = null,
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

  if (!userPhone) {
    throw createError({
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
          rooms: true,
        },
      },
      aleanListingData: {
        select: {
          RoomCategoryList: true,
        },
      },
    },
  });

  if (!listing) {
    throw createError({ statusCode: 404, message: 'Объект не найден' });
  }

  if (userId) {
    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
    });
    if (!user) {
      throw createError({ statusCode: 404, message: 'Пользователь не найден' });
    }
  }

  const managerId = listing.managerId;
  const bookingUUID = v1();
  const isAdminCreated = !!(actor && ['ADMIN', 'MANAGER'].includes(actor.role));
  const isLandlordCreated = !!(actor && ['LANDLORD'].includes(actor.role));
  let resolvedUserId: number | null = userId;

  if (!resolvedUserId && userEmail && userEmail.length > 1) {
    const userFromDB = await prisma.user.findUnique({
      where: {
        email: userEmail,
      },
    });

    if (!userFromDB) {
      const createdUser = await prisma.user.create({
        data: {
          email: userEmail,
          name: userName,
          surname: userSurname,
          patronymic: userPatronymic?.trim() || null,
          phone: userPhone,
        },
      });
      resolvedUserId = createdUser.id;
    } else {
      resolvedUserId = userFromDB.id;
    }
  }

  const bookingCreateInput: Prisma.BookingCreateInput = {
    checkIn: new Date(checkIn),
    checkOut: new Date(checkOut),
    userName,
    userSurname,
    userPatronymic: userPatronymic?.trim() || null,
    userPhone,
    userEmail,
    adults,
    childrens,
    childrenAges: JSON.stringify(childrenAges),
    isUserCreated: !!isUserCreated,
    comment,
    transfer,
    transferComment,
    totalPrice,
    prepay,
    listing: {
      connect: {
        id: listingId,
      },
    },
    isLandlordCreated,
    sourceType: listing.sourceType,
    uuid: bookingUUID,
    nightsCount,
    bonusApplied,
    bonusAppliedCount,
    isAdminCreated,
    status: isLandlordCreated ? 'CONFIRMED' : status,
    prepayWithBonus,
    totalPriceWithBonus,
  };

  if (guests && Array.isArray(guests) && guests.length > 0) {
    bookingCreateInput.guests = {
      create: guests.map((guest) => ({
        name: guest.name,
        surname: guest.surname,
        patronymic: guest.patronymic?.trim() || null,
      })),
    };
  }

  if (resolvedUserId) {
    bookingCreateInput.user = {
      connect: {
        id: resolvedUserId,
      },
    };
  }

  if (managerId) {
    bookingCreateInput.managedBy = {
      connect: {
        id: managerId,
      },
    };
  }

  if (aleanBookingPacket) {
    bookingCreateInput.aleanBookingPacket = {
      create: {
        totalPrice: aleanBookingPacket.totalPrice,
        nightsCount: aleanBookingPacket.nightsCount,
        dailyPrice: aleanBookingPacket.dailyPrice,
        placingName: aleanBookingPacket.placingName,
        packetName: aleanBookingPacket.packetName.trim(),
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

  const newBooking = await prisma.booking.create({
    data: bookingCreateInput,
    include: {
      managedBy: true,
      aleanBookingPacket: true,
      aleanPaymentInfo: true,
      user: true,
      room: true,
      aleanRoom: true,
      listing: {
        include: {
          manualListingData: true,
        },
      },
      guests: true,
    },
  });

  if (newBooking.status === 'CONFIRMED' && userEmail && userEmail.length > 1) {
    await sendBookingVoucherEmail(newBooking);
  }

  await upsertListingStatistic(listingId, 'submits', 1);

  if (managerId && isUserCreated) {
    const admins = await prisma.user.findMany({
      where: {
        role: 'ADMIN',
      },
    });
    const manager = await prisma.user.findUnique({
      where: {
        id: managerId,
      },
      select: {
        telegramId: true,
        name: true,
      },
    });

    if (!manager) {
      throw createError({ statusCode: 404, message: 'Менеджер не найден' });
    }

    await telegramService.notifyBookingToManager(
      manager.telegramId,
      manager.name,
      admins.map((admin) => admin.telegramId).filter((id): id is number => id !== null),
      newBooking,
    );
  }

  return {
    success: true,
    uuid: bookingUUID,
  };
}
