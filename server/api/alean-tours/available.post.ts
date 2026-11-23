import { searchAleanTourCatalog } from '#server/modules/alean/tours/catalog';
import { aleanTourCatalogBodySchema } from '#server/modules/alean/tours/schema';

export default defineEventHandler(async (event) => {
  const parsed = aleanTourCatalogBodySchema.safeParse(await readBody(event));

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные параметры каталога туров',
      data: parsed.error.issues,
    });
  }

  const pageQuery = getQuery(event).page;
  const parsedPage = typeof pageQuery === 'string' ? Number.parseInt(pageQuery, 10) : 1;
  const { booking, filters, sortBy, managerId } = parsed.data;

  return searchAleanTourCatalog(booking, filters, sortBy, parsedPage, managerId);
});
