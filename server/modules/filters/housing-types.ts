import { prisma } from '#server/db/prisma';

export async function loadHousingTypes(cityId: number | null) {
  try {
    // Сначала получим ID города по его названию
    const allTypes = await prisma.listingType.findMany({
      select: {
        id: true,
        name: true,
        value: true, // Предполагаем, что это поле тоже нужно включить
      },
    });
    // Для каждого типа жилья подсчитываем количество объектов в указанном городе
    const countsByType = await Promise.all(
      allTypes.map(async (type) => {
        const query = cityId
          ? {
              typeId: type.id,
              cityId: cityId,
            }
          : { typeId: type.id };

        const count = await prisma.listing.count({
          where: {
            ...query,
            validated: true,
          },
        });
        return {
          id: type.id,
          name: type.name,
          value: type.value,
          count: count,
        };
      }),
    );

    return countsByType.sort((a, b) => b.count - a.count);
  } catch (error) {
    console.error('Произошла ошибка при подсчёте объектов:', error);
  }
}
