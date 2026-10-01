import { previewListingPosition } from '#server/service/listing-position.service';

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

  const body = await readBody<{ position?: number }>(event, { strict: true });
  return previewListingPosition(listingId, body.position);
});
