import type {
  AleanImportEvent,
  AleanImportLogItem,
  AleanImportLogLevel,
  AleanImportSnapshot,
  AleanImportSummary
} from '#shared/types/admin/alean-import'

import { randomUUID } from 'node:crypto'
import { prisma } from '#server/db/prisma'
import { CacheUtils } from '#server/utils/cache.utils'

import { composeAleanFilters } from '../filters'
import { AleanRestService } from '../rest'
import { getAuthorizedAleanService } from '../session'
import { createListing } from './create-listing'
import { loadAbkhaziaHotels } from './hotels'
import { buildResultItem, getErrorMessage } from './mapping'
import { downloadMissingAleanPhotos, removePendingAleanPhotos } from './photos'
import { updateExistingListing } from './update-listing'

type Listener = (event: AleanImportEvent) => void

function cloneSnapshot(snapshot: AleanImportSnapshot): AleanImportSnapshot {
  return {
    ...snapshot,
    logs: snapshot.isRunning
      ? [...snapshot.logs]
      : [],
    missingListings: [...snapshot.missingListings],
    createdListings: [...snapshot.createdListings]
  }
}

class AleanImportService {
  private readonly restService = new AleanRestService()
  private readonly listeners = new Set<Listener>()
  private state: AleanImportSnapshot = this.createEmptySnapshot()

  subscribe(listener: Listener) {
    this.listeners.add(listener)

    return () => {
      this.listeners.delete(listener)
    }
  }

  getSnapshot() {
    return cloneSnapshot(this.state)
  }

  getSummary(): AleanImportSummary {
    const {
      logs: _logs,
      missingListings: _missingListings,
      createdListings: _createdListings,
      ...summary
    } = this.state
    return { ...summary }
  }

  isRunning() {
    return this.state.isRunning
  }

  start() {
    if (this.state.isRunning) {
      return false
    }

    this.state = {
      ...this.createEmptySnapshot(),
      runId: randomUUID(),
      isRunning: true,
      startedAt: new Date().toISOString()
    }

    this.broadcastSnapshot()

    void this.run()

    return true
  }

  private createEmptySnapshot(): AleanImportSnapshot {
    return {
      runId: null,
      isRunning: false,
      phase: 'idle',
      startedAt: null,
      finishedAt: null,
      total: 0,
      processed: 0,
      totalExisting: 0,
      updatedExisting: 0,
      missingInAlean: 0,
      totalNew: 0,
      created: 0,
      skipped: 0,
      failed: 0,
      error: null,
      logs: [],
      missingListings: [],
      createdListings: []
    }
  }

  private broadcast(event: AleanImportEvent) {
    for (const listener of this.listeners) {
      try {
        listener(event)
      } catch (error) {
        console.error('Ошибка отправки события импорта Alean:', error)
      }
    }
  }

  private broadcastSnapshot() {
    this.broadcast({
      type: 'snapshot',
      payload: this.getSnapshot()
    })
  }

  private broadcastSummary() {
    this.broadcast({
      type: 'summary',
      payload: this.getSummary()
    })
  }

  private emitLog(
    level: AleanImportLogLevel,
    message: string,
    options?: Partial<AleanImportLogItem>
  ) {
    const logItem: AleanImportLogItem = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      level,
      message,
      href: options?.href,
      linkLabel: options?.linkLabel
    }

    this.state.logs.push(logItem)

    this.broadcast({
      type: 'log',
      payload: logItem
    })
    this.broadcastSummary()
  }

  private async run() {
    try {
      this.emitLog('info', 'Старт синхронизации объектов Alean')

      await getAuthorizedAleanService()

      const [cities, listingTypes, existingListings, hotels] = await Promise.all([
        prisma.city.findMany({
          select: {
            id: true,
            slug: true,
            name: true
          }
        }),
        prisma.listingType.findMany({
          select: {
            id: true,
            value: true,
            name: true
          }
        }),
        prisma.listing.findMany({
          where: {
            sourceType: 'ALEAN'
          },
          select: {
            id: true,
            CID: true,
            title: true,
            city: {
              select: {
                name: true
              }
            },
            aleanListingData: {
              select: {
                CatalogID: true,
                CID: true,
                HotelName: true,
                TownName: true
              }
            }
          }
        }),
        loadAbkhaziaHotels(this.restService)
      ])

      const citiesBySlug = new Map(cities.map(city => [city.slug, city] as const))
      const listingTypesByValue = new Map(listingTypes.map(type => [type.value, type] as const))
      const hotelsByCatalogId = new Map(hotels.map(hotel => [hotel.id, hotel] as const))
      const existingCatalogIds = new Set(
        existingListings
          .map(listing => listing.aleanListingData?.CatalogID)
          .filter((catalogId): catalogId is number => typeof catalogId === 'number')
      )
      const newHotels = hotels.filter(hotel => !existingCatalogIds.has(hotel.id))

      this.state.totalExisting = existingListings.length
      this.state.totalNew = newHotels.length
      this.state.total = existingListings.length + newHotels.length
      this.broadcastSummary()
      this.emitLog(
        'info',
        `Найдено существующих объектов: ${existingListings.length}. Новых объектов к выгрузке: ${newHotels.length}.`
      )

      this.state.phase = 'updating-existing'
      this.broadcastSummary()
      this.emitLog('info', 'Старт обновления информации по существующим объектам')

      for (const existingListing of existingListings) {
        if (!existingListing.aleanListingData) {
          this.state.processed += 1
          this.state.skipped += 1
          this.broadcastSummary()
          this.emitLog(
            'warning',
            `Пропущен объект "${existingListing.title}": нет связанной записи AleanListingData.`
          )
          continue
        }

        const hotel = hotelsByCatalogId.get(existingListing.aleanListingData.CatalogID)

        if (!hotel) {
          const resultItem = buildResultItem({
            catalogId: existingListing.aleanListingData.CatalogID,
            cid: existingListing.aleanListingData.CID || existingListing.CID || 'unknown',
            title: existingListing.aleanListingData.HotelName || existingListing.title,
            cityName: existingListing.aleanListingData.TownName || existingListing.city.name
          })

          this.state.processed += 1
          this.state.missingInAlean += 1
          this.state.missingListings.push(resultItem)
          this.broadcastSummary()
          this.broadcastSnapshot()
          this.emitLog('warning', `Объект удален из Alean: ${resultItem.title}`, {
            href: resultItem.href,
            linkLabel: 'Открыть объект'
          })
          continue
        }

        try {
          const hotelDescription = await this.restService.getHotelDescription(hotel.id)
          const updatedListing = await updateExistingListing({
            existingListing,
            hotel,
            hotelDescription,
            citiesBySlug,
            listingTypesByValue
          })

          this.state.processed += 1
          this.state.updatedExisting += 1
          this.broadcastSummary()
          this.emitLog('success', `Обновлен объект: ${updatedListing.title}`, {
            href: updatedListing.href,
            linkLabel: 'Открыть объект'
          })
        } catch (error) {
          this.state.processed += 1
          this.state.failed += 1
          this.broadcastSummary()
          this.emitLog(
            'error',
            `Ошибка обновления "${existingListing.aleanListingData.HotelName}": ${getErrorMessage(error)}`
          )
        }
      }

      this.state.phase = 'importing-new'
      this.broadcastSummary()
      this.emitLog('info', 'Старт выгрузки новых объектов Alean')

      for (const hotel of newHotels) {
        try {
          const hotelDescription = await this.restService.getHotelDescription(hotel.id)
          const createdListing = await createListing({
            hotel,
            hotelDescription,
            citiesBySlug,
            listingTypesByValue
          })

          this.state.processed += 1
          this.state.created += 1
          this.state.createdListings.push(createdListing)
          this.broadcastSummary()
          this.broadcastSnapshot()
          this.emitLog('success', `Создан новый объект: ${createdListing.title}`, {
            href: createdListing.href,
            linkLabel: 'Открыть объект'
          })
        } catch (error) {
          this.state.processed += 1
          this.state.failed += 1
          this.broadcastSummary()
          this.emitLog('error', `Ошибка импорта "${hotel.name}": ${getErrorMessage(error)}`)
        }
      }

      this.state.phase = 'removing-photos'
      this.broadcastSummary()
      await removePendingAleanPhotos((level, message) => {
        this.emitLog(level, message)
      })

      this.state.phase = 'downloading-photos'
      this.broadcastSummary()
      await downloadMissingAleanPhotos((level, message) => {
        this.emitLog(level, message)
      })

      this.emitLog('info', 'Старт синхронизации фильтров Alean')
      const filtersComposeResult = await composeAleanFilters()
      this.emitLog(
        'success',
        `Синхронизированы фильтры Alean: инфраструктура ${filtersComposeResult.infrastructureLinksCreated}, питание ${filtersComposeResult.foodLinksCreated}.`
      )

      if (filtersComposeResult.unmatchedInfrastructureNames.length > 0) {
        this.emitLog(
          'warning',
          `Не сопоставлено названий инфраструктуры: ${filtersComposeResult.unmatchedInfrastructureNames.length}.`
        )
      }

      if (filtersComposeResult.unmatchedFoodEntries.length > 0) {
        this.emitLog(
          'warning',
          `Не сопоставлено комбинаций питания: ${filtersComposeResult.unmatchedFoodEntries.length}.`
        )
      }

      if (this.state.updatedExisting > 0 || this.state.created > 0) {
        await CacheUtils.updateCache()
        this.emitLog('success', 'Кэш каталога обновлен')
      }

      this.emitLog(
        'success',
        `Синхронизация завершена. Обновлено: ${this.state.updatedExisting}, новых: ${this.state.created}, удалено в Alean: ${this.state.missingInAlean}, ошибок: ${this.state.failed}`
      )
    } catch (error) {
      const message = getErrorMessage(error)
      this.state.error = message
      this.emitLog('error', `Выгрузка остановлена: ${message}`)
    } finally {
      this.state.isRunning = false
      this.state.phase = 'completed'
      this.state.finishedAt = new Date().toISOString()
      this.broadcastSummary()
      this.broadcastSnapshot()
    }
  }
}

const globalKey = '__auraAleanImportService__' as const
const globalScope = globalThis as typeof globalThis & {
  [globalKey]?: AleanImportService
}

export const aleanImportService = globalScope[globalKey] ?? new AleanImportService()

if (!globalScope[globalKey]) {
  globalScope[globalKey] = aleanImportService
}
