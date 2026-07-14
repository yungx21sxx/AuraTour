import { setResponseStatus } from 'h3';

import { aleanImportService } from '#server/service/alean-import.service';

export default defineEventHandler((event) => {
  const user = event.context.user;

  if (!user || user.role !== 'ADMIN') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
    });
  }

  const started = aleanImportService.start();

  if (started) {
    setResponseStatus(event, 202);
  }

  return {
    started,
    snapshot: aleanImportService.getSnapshot(),
  };
});
