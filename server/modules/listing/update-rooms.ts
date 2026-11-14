import type { RoomCreateDTO } from '#shared/types/dto/listing-create.dto';
import type { Prisma } from '~~/prisma/generated/client';

import { prisma } from '#server/db/prisma';

export async function updateRooms(roomsDto: RoomCreateDTO[], listingId: number) {
  const existingRooms = await prisma.room.findMany({
    where: { listingId },
  });

  if (existingRooms.length > 0) {
    const existingRoomIds = existingRooms.map((room) => room.id);
    const newRoomIds = roomsDto.flatMap((room) => (room.id ? [room.id] : []));
    const roomIdsToDelete = existingRoomIds.filter((id) => !newRoomIds.includes(id));

    // Шаг 3: Удаление неактуальных номеров
    await prisma.room.deleteMany({
      where: {
        id: { in: roomIdsToDelete },
      },
    });
  }
  // Шаг 2: Определение номеров, которые необходимо удалить

  for (const room of roomsDto) {
    const {
      id: roomId,
      amenities: roomAmenities,
      photos: roomPhotos,
      pricePeriods: roomPricePeriods,
      ...roomData
    } = room;
    const photosWithPosition = roomPhotos.map((photo, index) => ({
      ...photo,
      position: index,
    }));

    const roomCreateQuery: Prisma.RoomCreateInput = {
      ...roomData,
      pricePeriods: {
        create: roomPricePeriods.map((period) => ({
          price: period.price,
          startDay: period.startDay,
          endDay: period.endDay,
          startMonth: period.startMonth,
          endMonth: period.endMonth,
        })),
      },
      amenities: {
        create: roomAmenities.map((i) => ({ name: i })),
      },
      listing: {
        connect: {
          id: listingId,
        },
      },
    };

    if (roomPhotos.length > 0) {
      roomCreateQuery.photos = {
        connect: photosWithPosition.map((photo) => ({ id: photo.photoId })),
      };
    }

    if (roomId && existingRooms.find((room) => room.id === roomId)) {
      await prisma.pricePeriod.deleteMany({
        where: {
          roomId: roomId,
        },
      });
      await prisma.roomAmenity.deleteMany({
        where: {
          roomId: roomId,
        },
      });
      await prisma.room.update({
        where: { id: roomId },
        data: {
          ...roomData,
          listingId,
          pricePeriods: {
            create: roomPricePeriods.map((period) => ({
              price: period.price,
              startDay: period.startDay,
              endDay: period.endDay,
              startMonth: period.startMonth,
              endMonth: period.endMonth,
            })),
          },
          photos: {
            connect: photosWithPosition.map((photo) => ({ id: photo.photoId })),
          },
          amenities: {
            create: roomAmenities.map((i) => ({ name: i })),
          },
        },
      });
      for (const listingPhoto of photosWithPosition) {
        await prisma.photo.update({
          where: { id: listingPhoto.photoId },
          data: {
            position: listingPhoto.position,
          },
        });
      }
    } else {
      // Создание нового номера
      await prisma.room.create({
        data: roomCreateQuery,
      });
    }
  }
}
