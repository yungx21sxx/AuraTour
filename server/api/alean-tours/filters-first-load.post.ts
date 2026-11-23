import { loadAleanTourFilters } from '#server/modules/alean/tours/catalog';
import { aleanTourFiltersBodySchema } from '#server/modules/alean/tours/schema';

export default defineEventHandler(async (event) => {
  const parsed = aleanTourFiltersBodySchema.safeParse(await readBody(event));

  if (!parsed.success) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректные параметры фильтров туров',
      data: parsed.error.issues,
    });
  }

  return loadAleanTourFilters(parsed.data);
});
