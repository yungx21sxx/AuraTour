import { randomUUID } from 'node:crypto';

import { getAleanAvailabilityWithRetry } from '#server/service/alean-availability.service';
import { prisma } from '#server/service/prisma.service';
import type {
  AleanPricesEvent,
  AleanPricesLogItem,
  AleanPricesLogLevel,
  AleanPricesSnapshot,
  AleanPricesSummary,
} from '#shared/types/admin/alean-prices';
import type { ReservationAbodeTable, ReservationParams } from '#shared/types/server/alean.soap';

interface MonthlyRange {
  periodStartDate: Date;
  periodEndDate: Date;
  checkInDate: string;
  checkOutDate: string;
}

interface RoomCIDWithOffers {
  roomCategoryCID: string;
  roomOffers: Array<{
    totalPrice: number;
    dailyPrice: number;
  }>;
}

interface AleanPricePeriodImportParams {
  startDate: string;
  endDate: string;
}

type Listener = (event: AleanPricesEvent) => void;

export type AleanPricePeriodImportSummary = AleanPricesSummary;

function serializeUnknown(value: unknown): string {
  if (typeof value === 'string') {
    return value;
  }

  if (value === null || value === undefined) {
    return '';
  }

  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'object' && error !== null) {
    const maybeError = error as Record<string, unknown>;
    const statusMessage =
      maybeError.statusMessage ?? maybeError.message ?? maybeError.statusText ?? maybeError.data;

    const serialized = serializeUnknown(statusMessage);
    if (serialized) {
      return serialized;
    }
  }

  return serializeUnknown(error) || 'Неизвестная ошибка';
}

function createAbortError(message = 'Выгрузка цен остановлена пользователем') {
  const error = new Error(message);
  error.name = 'AbortError';
  return error;
}

function isAbortError(error: unknown) {
  if (error instanceof Error) {
    return error.name === 'AbortError' || error.message === 'The operation was aborted';
  }

  return false;
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw createAbortError(typeof signal.reason === 'string' ? signal.reason : undefined);
  }
}

function cloneSnapshot(snapshot: AleanPricesSnapshot): AleanPricesSnapshot {
  return {
    ...snapshot,
    logs: [...snapshot.logs],
  };
}

function formatDateUTC(date: Date) {
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

function toUtcDate(dateValue: string) {
  const [year, month, day] = dateValue.split('-').map((part) => Number(part));

  if (!year || !month || !day) {
    throw new Error(`Некорректная дата: ${dateValue}`);
  }

  return new Date(Date.UTC(year, month - 1, day));
}

function getTomorrowDateString() {
  const tomorrow = new Date();
  tomorrow.setUTCHours(0, 0, 0, 0);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return formatDateUTC(tomorrow);
}

function toUtcStartOfDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

function buildMonthlyRanges(startDate: Date, endDate: Date): MonthlyRange[] {
  const normalizedStartDate = toUtcStartOfDay(startDate);
  const normalizedEndDate = toUtcStartOfDay(endDate);
  const ranges: MonthlyRange[] = [];

  if (normalizedEndDate < normalizedStartDate) {
    return ranges;
  }

  const startYear = normalizedStartDate.getUTCFullYear();
  const startMonth = normalizedStartDate.getUTCMonth();
  const endYear = normalizedEndDate.getUTCFullYear();
  const endMonth = normalizedEndDate.getUTCMonth();

  const pushRange = (
    periodStartDate: Date,
    periodEndDate: Date,
    checkInDate: Date,
    checkOutDate: Date,
  ) => {
    const normalizedCheckInDate = toUtcStartOfDay(checkInDate);
    const normalizedCheckOutDate = toUtcStartOfDay(checkOutDate);

    if (normalizedCheckInDate > normalizedCheckOutDate) {
      return;
    }

    ranges.push({
      periodStartDate,
      periodEndDate,
      checkInDate: formatDateUTC(normalizedCheckInDate),
      checkOutDate: formatDateUTC(normalizedCheckOutDate),
    });
  };

  for (let year = startYear; year <= endYear; year += 1) {
    const monthFrom = year === startYear ? startMonth : 0;
    const monthTo = year === endYear ? endMonth : 11;

    for (let month = monthFrom; month <= monthTo; month += 1) {
      const monthStartDate = new Date(Date.UTC(year, month, 1));
      const monthEndDate = new Date(Date.UTC(year, month + 1, 0));
      const periodStartDate =
        monthStartDate < normalizedStartDate ? normalizedStartDate : monthStartDate;
      const periodEndDate = monthEndDate > normalizedEndDate ? normalizedEndDate : monthEndDate;

      if (periodStartDate > periodEndDate) {
        continue;
      }

      const firstHalfEndDate = new Date(Date.UTC(year, month, 15));
      const secondHalfStartDate = new Date(Date.UTC(year, month, 16));

      if (periodStartDate.getUTCDate() <= 15) {
        pushRange(
          periodStartDate,
          periodEndDate,
          periodStartDate,
          firstHalfEndDate < periodEndDate ? firstHalfEndDate : periodEndDate,
        );
      }

      if (periodEndDate >= secondHalfStartDate) {
        pushRange(
          periodStartDate,
          periodEndDate,
          periodStartDate > secondHalfStartDate ? periodStartDate : secondHalfStartDate,
          periodEndDate,
        );
      }
    }
  }

  return ranges;
}

function extractRoomOffers(
  availableRooms: ReservationAbodeTable,
  roomCategories: Array<{ RoomCategoryCID: string | null }>,
  reservationParams: ReservationParams,
): RoomCIDWithOffers[] {
  const roomCIDsWithPrices: RoomCIDWithOffers[] = [];

  for (const roomCategory of roomCategories) {
    if (!roomCategory.RoomCategoryCID) {
      continue;
    }

    const roomCategoryFromTable = availableRooms.RoomCategoryList?.RoomCategory?.find(
      (room) => room.CID === roomCategory.RoomCategoryCID,
    );

    if (!roomCategoryFromTable) {
      continue;
    }

    const roomOffers =
      availableRooms.OfferList?.Offer?.filter(
        (offer) => offer.RoomCategoryID === roomCategoryFromTable.RoomCategoryID,
      ) || [];

    const allRoomOffers = roomOffers
      .map((roomOffer) => {
        const price = roomOffer.VisitList.Visit.find((visit) =>
          visit.Begin.startsWith(reservationParams.checkInDate),
        );

        if (!price) {
          return null;
        }

        const nightsCount = Math.ceil(
          (new Date(reservationParams.checkOutDate).getTime() -
            new Date(reservationParams.checkInDate).getTime()) /
            (1000 * 3600 * 24),
        );
        const totalPrice = Math.trunc(Number.parseFloat(price.Cost));

        if (!Number.isFinite(totalPrice) || nightsCount <= 0) {
          return null;
        }

        return {
          totalPrice,
          dailyPrice: Math.trunc(totalPrice / nightsCount),
        };
      })
      .filter((offer): offer is { totalPrice: number; dailyPrice: number } => offer !== null);

    if (allRoomOffers.length === 0) {
      continue;
    }

    roomCIDsWithPrices.push({
      roomCategoryCID: roomCategory.RoomCategoryCID,
      roomOffers: allRoomOffers,
    });
  }

  return roomCIDsWithPrices;
}

async function fetchAvailabilityWithRetry(params: ReservationParams, signal?: AbortSignal) {
  throwIfAborted(signal);
  return await getAleanAvailabilityWithRetry(params, signal);
}

class AleanPriceImportService {
  private readonly listeners = new Set<Listener>();
  private state: AleanPricesSnapshot = this.createEmptySnapshot();
  private abortController: AbortController | null = null;

  subscribe(listener: Listener) {
    this.listeners.add(listener);

    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot() {
    return cloneSnapshot(this.state);
  }

  getSummary(): AleanPricePeriodImportSummary {
    const { logs: _logs, ...summary } = this.state;
    return { ...summary };
  }

  start(params: AleanPricePeriodImportParams) {
    if (this.state.isRunning) {
      return false;
    }

    this.abortController = new AbortController();

    const tomorrowDate = getTomorrowDateString();
    const normalizedEndDate = params.endDate.split('T')[0] ?? params.endDate;

    this.state = {
      ...this.createEmptySnapshot(),
      runId: randomUUID(),
      isRunning: true,
      startedAt: new Date().toISOString(),
      startDate: tomorrowDate,
      endDate: normalizedEndDate,
      tomorrowDate,
    };

    this.broadcast({
      type: 'snapshot',
      payload: this.getSnapshot(),
    });

    void this.run(params, this.abortController.signal);

    return true;
  }

  stop() {
    if (!this.state.isRunning || !this.abortController) {
      return false;
    }

    this.emitLog('warning', 'Получен запрос на остановку выгрузки цен');
    this.abortController.abort('Выгрузка цен остановлена пользователем');
    return true;
  }

  private createEmptySnapshot(): AleanPricesSnapshot {
    return {
      runId: null,
      isRunning: false,
      startedAt: null,
      finishedAt: null,
      startDate: null,
      endDate: null,
      tomorrowDate: null,
      totalListings: 0,
      processedListings: 0,
      updatedListings: 0,
      skippedListings: 0,
      failedListings: 0,
      createdPeriods: 0,
      error: null,
      logs: [],
    };
  }

  private broadcast(event: AleanPricesEvent) {
    for (const listener of this.listeners) {
      try {
        listener(event);
      } catch (error) {
        console.error('Ошибка отправки события выгрузки цен Alean:', error);
      }
    }
  }

  private broadcastSummary() {
    this.broadcast({
      type: 'summary',
      payload: this.getSummary(),
    });
  }

  private emitLog(level: AleanPricesLogLevel, message: string) {
    const logItem: AleanPricesLogItem = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      level,
      message,
    };

    this.state.logs.push(logItem);
    this.broadcast({
      type: 'log',
      payload: logItem,
    });
    this.broadcastSummary();
  }

  private async run({ endDate }: AleanPricePeriodImportParams, signal: AbortSignal) {
    try {
      throwIfAborted(signal);

      const tomorrowDate = getTomorrowDateString();
      const normalizedStartDate = tomorrowDate;
      const normalizedEndDate = endDate.split('T')[0] ?? endDate;
      const startDateUtc = toUtcDate(normalizedStartDate);
      const endDateUtc = toUtcDate(normalizedEndDate);

      if (endDateUtc <= startDateUtc) {
        throw new Error('Дата окончания должна быть позже даты начала');
      }

      const listings = await prisma.listing.findMany({
        where: {
          sourceType: 'ALEAN',
        },
        include: {
          aleanListingData: {
            include: {
              RoomCategoryList: true,
            },
          },
        },
      });

      const monthlyRanges = buildMonthlyRanges(startDateUtc, endDateUtc);

      this.state.startDate = normalizedStartDate;
      this.state.endDate = normalizedEndDate;
      this.state.tomorrowDate = tomorrowDate;
      this.state.totalListings = listings.length;
      this.broadcastSummary();

      this.emitLog(
        'info',
        `Старт выгрузки цен Alean: объектов ${listings.length}, диапазон ${normalizedStartDate} - ${normalizedEndDate}`,
      );

      for (const listing of listings) {
        try {
          throwIfAborted(signal);

          const hotelCID = listing.CID ?? listing.aleanListingData?.CID ?? null;
          const roomCategories = listing.aleanListingData?.RoomCategoryList ?? [];

          if (!hotelCID || roomCategories.length === 0) {
            this.state.processedListings += 1;
            this.state.skippedListings += 1;
            this.broadcastSummary();
            continue;
          }

          const roomCategoryCIDs = roomCategories
            .map((room) => room.RoomCategoryCID)
            .filter((cid): cid is string => Boolean(cid));

          if (roomCategoryCIDs.length === 0) {
            this.state.processedListings += 1;
            this.state.skippedListings += 1;
            this.broadcastSummary();
            continue;
          }

          this.emitLog('info', `Обрабатываю цены для ${hotelCID}`);

          const periodsToCreate: Array<{
            roomCategoryCID: string;
            startDate: Date;
            endDate: Date;
            price: number;
          }> = [];
          const roomMinByCategory = new Map<string, number>();
          let failedRangesCount = 0;

          for (const range of monthlyRanges) {
            throwIfAborted(signal);

            try {
              const params: ReservationParams = {
                hotelCIDs: [hotelCID],
                checkInDate: range.checkInDate,
                checkOutDate: range.checkOutDate,
                adults: 2,
                childrenAges: [],
              };
              const availableRooms = await fetchAvailabilityWithRetry(params, signal);

              if (!availableRooms?.RoomCategoryList) {
                throw new Error('Alean не вернул ReservationAbodeTable');
              }

              const roomCIDsWithPrices = extractRoomOffers(availableRooms, roomCategories, params);

              for (const room of roomCIDsWithPrices) {
                const minDailyPrice = Math.min(...room.roomOffers.map((offer) => offer.dailyPrice));

                if (!Number.isFinite(minDailyPrice)) {
                  continue;
                }

                periodsToCreate.push({
                  roomCategoryCID: room.roomCategoryCID,
                  price: minDailyPrice,
                  startDate: range.periodStartDate,
                  endDate: range.periodEndDate,
                });

                const currentMinPrice = roomMinByCategory.get(room.roomCategoryCID);
                if (currentMinPrice === undefined || minDailyPrice < currentMinPrice) {
                  roomMinByCategory.set(room.roomCategoryCID, minDailyPrice);
                }
              }
            } catch (error) {
              if (isAbortError(error)) {
                throw error;
              }

              failedRangesCount += 1;
              this.emitLog(
                'warning',
                `Не удалось получить период ${range.checkInDate} - ${range.checkOutDate} для ${hotelCID}: ${getErrorMessage(error)}`,
              );
              continue;
            }
          }

          if (periodsToCreate.length === 0) {
            this.state.processedListings += 1;
            this.state.failedListings += 1;
            this.broadcastSummary();
            this.emitLog(
              'error',
              `Не удалось получить ни одного периода цен для ${hotelCID}, старые данные не изменены`,
            );
            continue;
          }

          const successfulPeriodRanges = [
            ...new Map(
              periodsToCreate.map((period) => [
                `${period.startDate.toISOString()}_${period.endDate.toISOString()}`,
                {
                  startDate: period.startDate,
                  endDate: period.endDate,
                },
              ]),
            ).values(),
          ];
          const listingMinPrice = Math.min(...Array.from(roomMinByCategory.values()));
          throwIfAborted(signal);

          await prisma.$transaction(async (tx) => {
            await tx.aleanPricePeriod.deleteMany({
              where: {
                roomCategoryCID: {
                  in: roomCategoryCIDs,
                },
                OR: successfulPeriodRanges.map((periodRange) => ({
                  startDate: {
                    lte: periodRange.endDate,
                  },
                  endDate: {
                    gte: periodRange.startDate,
                  },
                })),
              },
            });

            await tx.aleanPricePeriod.createMany({
              data: periodsToCreate,
            });

            for (const [roomCategoryCID, minPrice] of roomMinByCategory.entries()) {
              await tx.roomCategory.update({
                where: {
                  RoomCategoryCID: roomCategoryCID,
                },
                data: {
                  minPrice,
                },
              });
            }

            if (Number.isFinite(listingMinPrice)) {
              await tx.listing.update({
                where: {
                  id: listing.id,
                },
                data: {
                  minPrice: listingMinPrice,
                },
              });
            }
          });

          this.state.processedListings += 1;
          this.state.updatedListings += 1;
          this.state.createdPeriods += periodsToCreate.length;
          this.broadcastSummary();

          if (failedRangesCount > 0) {
            this.emitLog(
              'warning',
              `Цены для ${hotelCID} обновлены частично: создано периодов ${periodsToCreate.length}, ошибок периодов ${failedRangesCount}`,
            );
          } else {
            this.emitLog(
              'success',
              `Цены для ${hotelCID} обновлены, создано периодов: ${periodsToCreate.length}`,
            );
          }
        } catch (error) {
          if (isAbortError(error)) {
            throw error;
          }

          console.error(
            `Ошибка при выгрузке цен для listing ${listing.CID}: ${getErrorMessage(error)}`,
          );
          this.state.processedListings += 1;
          this.state.failedListings += 1;
          this.broadcastSummary();
          this.emitLog(
            'error',
            `Ошибка при выгрузке цен для listing ${listing.CID}: ${getErrorMessage(error)}`,
          );
        }
      }

      this.emitLog(
        'success',
        `Выгрузка цен завершена. Обновлено объектов: ${this.state.updatedListings}, создано периодов: ${this.state.createdPeriods}`,
      );
    } catch (error) {
      if (isAbortError(error)) {
        this.emitLog('warning', getErrorMessage(error) || 'Выгрузка цен остановлена');
      } else {
        const message = getErrorMessage(error);
        this.state.error = message;
        this.emitLog('error', `Выгрузка цен остановлена: ${message}`);
      }
    } finally {
      this.state.isRunning = false;
      this.state.finishedAt = new Date().toISOString();
      this.abortController = null;
      this.broadcastSummary();
    }
  }
}

const globalKey = '__auraAleanPriceImportService__' as const;
const globalScope = globalThis as typeof globalThis & {
  [globalKey]?: AleanPriceImportService;
};

export const aleanPriceImportService = globalScope[globalKey] ?? new AleanPriceImportService();

if (!globalScope[globalKey]) {
  globalScope[globalKey] = aleanPriceImportService;
}
