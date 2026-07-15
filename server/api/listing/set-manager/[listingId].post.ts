import { prisma } from '#server/service/prisma.service';
import { CacheUtils } from '#server/utils/cache.utils';

export default defineEventHandler(async (event) => {
  const listingId = Number.parseInt(event.context.params?.listingId ?? '', 10);

  if (Number.isNaN(listingId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid listing ID',
    });
  }

  const { managerId } = await readBody(event);

  const updatedListing = await prisma.listing.update({
    where: {
      id: listingId,
    },
    data: {
      validated: true,
      manager: {
        connect: {
          id: managerId,
        },
      },
    },
  });
  await CacheUtils.updateCache();
  return updatedListing;
});
