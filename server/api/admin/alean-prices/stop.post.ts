import { aleanPriceImportService } from '#server/modules/alean';

export default defineEventHandler((event) => {
  const user = event.context.user;

  if (!user || user.role !== 'ADMIN') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
    });
  }

  return {
    stopped: aleanPriceImportService.stop(),
    snapshot: aleanPriceImportService.getSnapshot(),
  };
});
