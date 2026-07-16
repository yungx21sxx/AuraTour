import { prisma } from '#server/service/prisma.service';
import type { InitialDataResponse } from '#shared/types/response/listing-update-data.response';
export default defineEventHandler(async (): Promise<InitialDataResponse> => {
  // Получение данных из базы данных
  const cities = await prisma.city.findMany({
    select: {
      id: true,
      name: true,
      regionId: true,
    },
  });

  const amenities = await prisma.amenity.findMany({
    select: {
      id: true,
      name: true,
      value: true,
    },
  });

  const foodOptions = await prisma.food.findMany({
    select: {
      id: true,
      name: true,
      value: true,
    },
  });

  const housingTypes = await prisma.listingType.findMany({
    select: {
      id: true,
      name: true,
      value: true,
    },
  });

  const infrastructure = await prisma.infrastructure.findMany({
    select: {
      id: true,
      name: true,
      value: true,
    },
  });

  const response: InitialDataResponse = {
    cities,
    amenities,
    foodOptions,
    housingTypes,
    infrastructure,
  };

  return response;
});
