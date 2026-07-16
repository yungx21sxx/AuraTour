import { prisma } from '#server/service/prisma.service';
import type { ManagerOption } from '#shared/types/response/listing-update-data.response';

export default defineEventHandler(async (): Promise<ManagerOption[]> => {
  const managers = await prisma.user.findMany({
    where: {
      role: {
        in: ['ADMIN', 'MANAGER'],
      },
    },
    select: {
      name: true,
      surname: true,
      id: true,
    },
  });
  return managers.map((manager) => ({
    fullName: `${manager.name} ${manager.surname || ''}`,
    id: manager.id,
  }));
});
