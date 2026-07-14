import { getAuthorizedAleanService } from '#server/service/alean-session.service';
import { AleanService } from '#server/service/alean.service';
import { prisma } from '#server/service/prisma.service';
import type { ReservationAbodeTable, ReservationParams } from '#shared/types/server/alean.soap';

function normalizeDate(dateValue: string) {
  return dateValue.split('T')[0] ?? dateValue;
}

function normalizeReservationParams(params: ReservationParams): ReservationParams {
  return {
    hotelCIDs: params.hotelCIDs,
    checkInDate: normalizeDate(params.checkInDate),
    checkOutDate: normalizeDate(params.checkOutDate),
    adults: params.adults,
    childrenAges: params.childrenAges ?? [],
  };
}

export async function getAleanAvailabilityWithRetry(
  params: ReservationParams,
  signal?: AbortSignal,
): Promise<ReservationAbodeTable> {
  const normalizedParams = normalizeReservationParams(params);

  const { aleanService, sessionId } = await getAuthorizedAleanService(signal);

  try {
    return await aleanService.getAvailability(normalizedParams, sessionId, signal);
  } catch (error) {
    console.error('Ошибка при получении данных о доступности:', error);

    const newAleanService = new AleanService('');
    const newSessionId = await newAleanService.login(signal);

    if (!newSessionId) {
      throw new Error('Не удалось получить новую сессию Alean');
    }

    await prisma.aleanSession.create({
      data: { sessionId: newSessionId },
    });

    const retryAleanService = new AleanService(newSessionId);
    return await retryAleanService.getAvailability(normalizedParams, newSessionId, signal);
  }
}
