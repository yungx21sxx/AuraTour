import { updateListingPosition } from '#server/service/listing-position.service';
import { CacheUtils } from '#server/utils/cache.utils';

export default defineEventHandler(async (event) => {
  const user = event.context.user;
  if (!user || user.role !== 'ADMIN') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
    });
  }

  const listingId = Number(getRouterParam(event, 'id'));
  if (!Number.isInteger(listingId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректный идентификатор объекта',
    });
  }

  const { position } = await readBody<{ position: number }>(event, { strict: true });
  await CacheUtils.updateCache();
  return updateListingPosition(listingId, position);
});
