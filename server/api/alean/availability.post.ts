import { getAleanAvailabilityWithRetry } from '~~/server/service/alean-availability.service';
import type { ReservationParams } from '~~/shared/types/server/alean.soap';

export default defineEventHandler(async (event) => {
  const dto = await readBody<ReservationParams>(event);
  try {
    return await getAleanAvailabilityWithRetry(dto);
  } catch (retryError) {
    console.error('Повторная попытка также завершилась ошибкой:', retryError);
    throw createError({
      statusCode: 500,
      message: 'Ошибка при получении данных о доступности после повторной попытки',
    });
  }
});
