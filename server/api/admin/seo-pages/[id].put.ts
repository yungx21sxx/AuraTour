import { prisma } from '#server/service/prisma.service';
import { z } from 'zod';

const updateSeoPageSchema = z.object({
  title: z.string().trim().min(1, 'Укажите заголовок'),
  description: z.string().trim().min(1, 'Укажите описание'),
});

export default defineEventHandler(async (event) => {
  const user = event.context.user;

  if (!user || user.role !== 'ADMIN') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
    });
  }

  const id = Number(event.context.params?.id);

  if (!Number.isInteger(id) || id <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid SEO page id',
    });
  }

  const body = await readBody(event);
  const parsedBody = updateSeoPageSchema.safeParse(body);

  if (!parsedBody.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Validation Error',
      data: parsedBody.error.issues,
    });
  }

  const existingSeoPage = await prisma.seoPage.findUnique({
    where: { id },
    select: { id: true },
  });

  if (!existingSeoPage) {
    throw createError({
      statusCode: 404,
      statusMessage: 'SEO page not found',
    });
  }

  const item = await prisma.seoPage.update({
    where: { id },
    data: {
      title: parsedBody.data.title,
      description: parsedBody.data.description,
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
    item,
  };
});
