import ListingsService from '#server/service/listings.service';

export default defineEventHandler(async (event) => {
  const userId = Number.parseInt(event.context.params?.userId ?? '', 10);

  if (Number.isNaN(userId)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Invalid user ID',
    });
  }

  return ListingsService.getUserListings(userId);
});
