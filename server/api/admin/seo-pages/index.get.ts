import { prisma } from '#server/service/prisma.service';

export default defineEventHandler(async (event) => {
  const user = event.context.user;

  if (!user || user.role !== 'ADMIN') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
    });
  }

  const items = await prisma.seoPage.findMany({
    orderBy: {
      path: 'asc',
    },
    select: {
      id: true,
      path: true,
      smallTitle: true,
      title: true,
      description: true,
      lastModified: true,
      city: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
      ListingType: {
        select: {
          id: true,
          name: true,
          value: true,
        },
      },
    },
  });

  return {
    items,
  };
});
