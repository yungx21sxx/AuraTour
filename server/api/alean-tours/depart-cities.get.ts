import { prisma } from '#server/db/prisma';
import type { AleanDepartCitiesResponse } from '#shared/types/dto/alean-tour-catalog.dto';

const ABKHAZIA_CID = 'abhaziya';

export default defineEventHandler(async (): Promise<AleanDepartCitiesResponse> => {
  const cities = await prisma.aleanDepartCity.findMany({
    where: {
      countries: {
        some: {
          direction: 'TO',
          countryCid: ABKHAZIA_CID,
        },
      },
    },
    select: {
      id: true,
      cid: true,
      name: true,
    },
  });

  cities.sort((left, right) => left.name.localeCompare(right.name, 'ru'));

  return { cities };
});
