import { randomUUID } from 'node:crypto';

import { prisma } from '#server/db/prisma';
import { CacheUtils } from '#server/utils/cache.utils';
import type {
  AleanPricesEvent,
  AleanPricesLogItem,
  AleanPricesLogLevel,
  AleanPricesSnapshot,
  AleanPricesSummary,
} from '#shared/types/admin/alean-prices';

import { getErrorMessage, isAbortError, throwIfAborted } from './errors';
import { importListingPrices } from './import-listing';
import { buildMonthlyRanges, getTomorrowDateString, toUtcDate } from './ranges';

interface AleanPricePeriodImportParams {
  startDate: string;
  endDate: string;
}

type Listener = (event: AleanPricesEvent) => void;

export type AleanPricePeriodImportSummary = AleanPricesSummary;

function cloneSnapshot(snapshot: AleanPricesSnapshot): AleanPricesSnapshot {
  return {
    ...snapshot,
    logs: [...snapshot.logs],
  };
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

      throwIfAborted(signal);
      const deletedPeriods = await prisma.aleanPricePeriod.deleteMany();
      this.emitLog(
        'info',
        `Удалены все периоды цен Alean: ${deletedPeriods.count}. minPrice сохранены до получения новых цен`,
      );

      for (const listing of listings) {
        const result = await importListingPrices(
          listing,
          monthlyRanges,
          signal,
          (level, message) => {
            this.emitLog(level, message);
          },
        );

        if (result.status === 'skipped') {
          this.state.processedListings += 1;
          this.state.skippedListings += 1;
          this.broadcastSummary();
          continue;
        }

        if (result.status === 'no-prices') {
          this.state.processedListings += 1;
          this.state.failedListings += 1;
          this.broadcastSummary();
          this.emitLog(
            'error',
            `Не удалось получить ни одного периода цен для ${result.hotelCID}, minPrice не изменены`,
          );
          continue;
        }

        if (result.status === 'error') {
          console.error(`Ошибка при выгрузке цен для listing ${listing.CID}: ${result.message}`);
          this.state.processedListings += 1;
          this.state.failedListings += 1;
          this.broadcastSummary();
          this.emitLog(
            'error',
            `Ошибка при выгрузке цен для listing ${listing.CID}: ${result.message}`,
          );
          continue;
        }

        this.state.processedListings += 1;
        this.state.updatedListings += 1;
        this.state.createdPeriods += result.createdPeriods;
        this.broadcastSummary();

        if (result.failedRangesCount > 0) {
          this.emitLog(
            'warning',
            `Цены для ${result.hotelCID} обновлены частично: создано периодов ${result.createdPeriods}, ошибок периодов ${result.failedRangesCount}`,
          );
        } else {
          this.emitLog(
            'success',
            `Цены для ${result.hotelCID} обновлены, создано периодов: ${result.createdPeriods}`,
          );
        }
      }
      if (this.state.updatedListings > 0) {
        await CacheUtils.updateCache();
        this.emitLog('success', 'Кэш каталога обновлен');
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
