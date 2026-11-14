import { prisma } from '#server/db/prisma';

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id');
  return await prisma.closedDates.delete({
    where: {
      id: parseInt(<string>id),
    },
  });
});
