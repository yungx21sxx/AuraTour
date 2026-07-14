import { statisticsDateRangeSchema } from '#server/schemas/statistics.schemas';
import type { StatisticsRequestBody } from '#server/utils/statistics-cities.utils';
import { getCitiesStatistics } from '#server/utils/statistics-cities.utils';

export default defineEventHandler(async (event) => {
  const body = await readBody<StatisticsRequestBody>(event);
  const validationResult = statisticsDateRangeSchema.safeParse(body);

  if (!validationResult.success) {
    return sendError(
      event,
      createError({
        statusCode: 400,
        statusMessage: 'Validation error',
        data: validationResult.error.issues,
      }),
    );
  }

  try {
    const { allStatistics } = await getCitiesStatistics(validationResult.data);

    return {
      allStatistics,
    };
  } catch (error) {
    console.error('Error fetching summary statistics:', error);
    return sendError(
      event,
      createError({
        statusCode: 500,
        statusMessage: 'Internal server error',
      }),
    );
  }
});
