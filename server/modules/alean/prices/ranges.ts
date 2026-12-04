export interface MonthlyRange {
  periodStartDate: Date
  periodEndDate: Date
  checkInDate: string
  checkOutDate: string
}

export function formatDateUTC(date: Date) {
  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0')
  ].join('-')
}

export function toUtcDate(dateValue: string) {
  const [year, month, day] = dateValue.split('-').map(part => Number(part))

  if (!year || !month || !day) {
    throw new Error(`Некорректная дата: ${dateValue}`)
  }

  return new Date(Date.UTC(year, month - 1, day))
}

export function getTomorrowDateString() {
  const tomorrow = new Date()
  tomorrow.setUTCHours(0, 0, 0, 0)
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  return formatDateUTC(tomorrow)
}

export function toUtcStartOfDay(date: Date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
}

export function buildMonthlyRanges(startDate: Date, endDate: Date): MonthlyRange[] {
  const normalizedStartDate = toUtcStartOfDay(startDate)
  const normalizedEndDate = toUtcStartOfDay(endDate)
  const ranges: MonthlyRange[] = []

  if (normalizedEndDate < normalizedStartDate) {
    return ranges
  }

  const startYear = normalizedStartDate.getUTCFullYear()
  const startMonth = normalizedStartDate.getUTCMonth()
  const endYear = normalizedEndDate.getUTCFullYear()
  const endMonth = normalizedEndDate.getUTCMonth()

  const pushRange = (periodStartDate: Date, periodEndDate: Date) => {
    if (periodStartDate > periodEndDate) {
      return
    }

    // Период включает последний день, а дата выезда не входит в оплаченные ночи.
    const checkOutDate = new Date(periodEndDate)
    checkOutDate.setUTCDate(checkOutDate.getUTCDate() + 1)

    ranges.push({
      periodStartDate,
      periodEndDate,
      checkInDate: formatDateUTC(periodStartDate),
      checkOutDate: formatDateUTC(checkOutDate)
    })
  }

  for (let year = startYear; year <= endYear; year += 1) {
    const monthFrom = year === startYear
      ? startMonth
      : 0
    const monthTo = year === endYear
      ? endMonth
      : 11

    for (let month = monthFrom; month <= monthTo; month += 1) {
      const monthStartDate = new Date(Date.UTC(year, month, 1))
      const monthEndDate = new Date(Date.UTC(year, month + 1, 0))
      const periodStartDate
        = monthStartDate < normalizedStartDate
          ? normalizedStartDate
          : monthStartDate
      const periodEndDate = monthEndDate > normalizedEndDate
        ? normalizedEndDate
        : monthEndDate

      if (periodStartDate > periodEndDate) {
        continue
      }

      const firstHalfEndDate = new Date(Date.UTC(year, month, 15))
      const secondHalfStartDate = new Date(Date.UTC(year, month, 16))

      if (periodStartDate.getUTCDate() <= 15) {
        pushRange(
          periodStartDate,
          firstHalfEndDate < periodEndDate
            ? firstHalfEndDate
            : periodEndDate
        )
      }

      if (periodEndDate >= secondHalfStartDate) {
        pushRange(
          periodStartDate > secondHalfStartDate
            ? periodStartDate
            : secondHalfStartDate,
          periodEndDate
        )
      }
    }
  }

  return ranges
}
