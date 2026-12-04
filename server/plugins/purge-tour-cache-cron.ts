import { purgeExpiredAleanRoomFlightsCache } from '#server/modules/alean/hotel/flight-catalog'
import { purgeExpiredAleanTourCache } from '#server/modules/alean/tours/catalog'

const ONE_DAY_MS = 24 * 60 * 60 * 1000
const RUN_HOUR_UTC = 3
const globalKey = '__auraPurgeTourCacheCronState__' as const

interface CronState {
  timeoutId: ReturnType<typeof setTimeout> | null
  isRunning: boolean
}

const globalScope = globalThis as typeof globalThis & {
  [globalKey]?: CronState
}

function getDelayUntilNextRun(now: Date) {
  const nextRun = new Date(now)
  nextRun.setUTCHours(RUN_HOUR_UTC, 0, 0, 0)

  if (nextRun.getTime() <= now.getTime()) {
    nextRun.setUTCDate(nextRun.getUTCDate() + 1)
  }

  return nextRun.getTime() - now.getTime()
}

export default defineNitroPlugin(() => {
  const cronState
    = globalScope[globalKey]
      ?? ({
        timeoutId: null,
        isRunning: false
      } satisfies CronState)

  globalScope[globalKey] = cronState

  if (cronState.timeoutId) {
    return
  }

  const scheduleNextRun = (delayMs: number) => {
    cronState.timeoutId = setTimeout(async () => {
      cronState.timeoutId = null

      if (cronState.isRunning) {
        scheduleNextRun(ONE_DAY_MS)
        return
      }

      cronState.isRunning = true

      try {
        await Promise.all([
          purgeExpiredAleanTourCache(),
          purgeExpiredAleanRoomFlightsCache()
        ])
      } catch (error) {
        console.error('[tour-cache] Ошибка очистки устаревшего кэша туров:', error)
      } finally {
        cronState.isRunning = false
        scheduleNextRun(ONE_DAY_MS)
      }
    }, delayMs)
  }

  scheduleNextRun(getDelayUntilNextRun(new Date()))
})
