import { prisma } from '#server/db/prisma';

export async function countListingsPerAmenityByCity(cityId: number | null) {
  const amenities = await prisma.amenity.findMany();
  const counts = [];

  for (const amenity of amenities) {
    // Для каждого удобства подсчитываем количество связанных объектов аренды в указанном городе
    const count = await prisma.listingAmenity.count({
      where: {
        amenityId: amenity.id,
        listing: cityId
          ? {
              cityId: cityId,
            }
          : {},
      },
    });

    counts.push({
      id: amenity.id,
      name: amenity.name,
      value: amenity.value,
      count: count,
    });
  }

  return counts.sort((a, b) => b.count - a.count);
}

export async function countListingsPerInfrastructureByCity(cityId: number | null) {
  const infrastructures = await prisma.infrastructure.findMany();
  const counts = [];

  for (const infrastructure of infrastructures) {
    // Для каждого удобства подсчитываем количество связанных объектов аренды в указанном городе
    const count = await prisma.listingInfrastructure.count({
      where: {
        infrastructureId: infrastructure.id,
        listing: cityId
          ? {
              cityId: cityId,
            }
          : {},
      },
    });

    counts.push({
      id: infrastructure.id,
      name: infrastructure.name,
      value: infrastructure.value,
      count: count,
    });
  }

  return counts.sort((a, b) => b.count - a.count);
}

export async function countListingsPerFoodTypeByCity(cityId: number | null) {
  const foods = await prisma.food.findMany();
  const counts = [];

  for (const food of foods) {
    // Для каждого удобства подсчитываем количество связанных объектов аренды в указанном городе
    const count = await prisma.listingFood.count({
      where: {
        foodId: food.id,
        listing: cityId
          ? {
              cityId: cityId,
            }
          : {},
      },
    });

    counts.push({
      id: food.id,
      name: food.name,
      value: food.value,
      count: count,
    });
  }

  return counts.sort((a, b) => b.count - a.count);
}
