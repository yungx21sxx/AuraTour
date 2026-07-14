import { setResponseStatus } from 'h3';

import { aleanPriceImportService } from '#server/service/alean-price-import.service';

interface UpdateAleanPricesBody {
  startDate: string;
  endDate: string;
}

export default defineEventHandler(async (event) => {
  const user = event.context.user;

  if (!user || user.role !== 'ADMIN') {
    throw createError({
      statusCode: 403,
      statusMessage: 'Forbidden',
    });
  }

  const body = await readBody<UpdateAleanPricesBody>(event, { strict: true });

  if (!body?.startDate || !body?.endDate) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Необходимо передать startDate и endDate',
    });
  }

  const started = aleanPriceImportService.start(body);

  if (started) {
    setResponseStatus(event, 202);
  }

  return {
    started,
    snapshot: aleanPriceImportService.getSnapshot(),
  };
});
