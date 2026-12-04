<script setup lang="ts">
import type {
  UserActivityStats,
  UserAnalyticsMonth,
  UserAnalyticsResponse,
  UserManagerKpi,
  UserOwnerStats
} from '#shared/types/response/user-analytics.response'
import { computed } from 'vue'
import { formatDate } from '~/common/lib/dateUtils'

const props = defineProps<{
  analytics: UserAnalyticsResponse
  section?: 'kpi' | 'trips' | 'owner'
}>()

interface LedgerRow {
  label: string
  value: string
  attention?: boolean
}

interface Figure {
  value: string
  note: string
  when?: string
}

const currencyFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0
})
const numberFormatter = new Intl.NumberFormat('ru-RU')

const maxMonthProfit = computed(() =>
  Math.max(...(props.analytics.managerKpi?.months.map(month => month.profit) ?? [0]), 0)
)

const showsTrips = computed(() => !props.section || props.section === 'trips')
const showsOwner = computed(() => !props.section || props.section === 'owner')
const showsKpi = computed(() => !props.section || props.section === 'kpi')

const guestFigure = computed(() => buildGuestFigure(props.analytics.guest))
const guestRows = computed(() => guestLedger(props.analytics.guest))
const ownerFigure = computed(() =>
  props.analytics.owner
    ? buildOwnerFigure(props.analytics.owner)
    : null
)
const ownerRows = computed(() =>
  props.analytics.owner
    ? ownerLedger(props.analytics.owner)
    : []
)
const managerFigure = computed(() =>
  props.analytics.managerKpi
    ? buildManagerFigure(props.analytics.managerKpi)
    : null
)
const managerRows = computed(() =>
  props.analytics.managerKpi
    ? managerLedger(props.analytics.managerKpi)
    : []
)

function formatCurrency(value: number) {
  return currencyFormatter.format(value)
}

function formatNumber(value: number) {
  return numberFormatter.format(value)
}

function formatPercent(value: number | null) {
  if (value == null) {
    return '—'
  }

  return `${formatNumber(value)}%`
}

function plural(value: number, one: string, few: string, many: string) {
  const abs = Math.abs(value) % 100
  const last = abs % 10

  if (abs > 10 && abs < 20) {
    return many
  }

  if (last > 1 && last < 5) {
    return few
  }

  if (last === 1) {
    return one
  }

  return many
}

function compactMoney(value: number) {
  if (value >= 1_000_000) {
    return `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 }).format(value / 1_000_000)} млн`
  }

  if (value >= 10_000) {
    return `${new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(value / 1_000)} тыс.`
  }

  return formatNumber(value)
}

function barWidth(value: number) {
  if (maxMonthProfit.value <= 0 || value <= 0) {
    return '0%'
  }

  return `${Math.max(8, Math.round((value / maxMonthProfit.value) * 100))}%`
}

function monthDetail(month: UserAnalyticsMonth) {
  const bookings = `${formatNumber(month.confirmedCount)} ${plural(
    month.confirmedCount,
    'бронь',
    'брони',
    'броней'
  )}`

  return `${bookings}, прибыль ${formatCurrency(month.profit)}`
}

function buildGuestFigure(stats: UserActivityStats): Figure {
  const when = stats.nextCheckIn
    ? `Заезд ${formatDate(new Date(stats.nextCheckIn))}`
    : ''

  if (stats.confirmedBookingsCount === 0) {
    return {
      value: formatCurrency(0),
      note: 'Подтверждённых поездок пока нет.',
      when
    }
  }

  const nights = `${formatNumber(stats.nightsCount)} ${plural(stats.nightsCount, 'ночь', 'ночи', 'ночей')}`

  return {
    value: formatCurrency(stats.confirmedBookingsSum),
    note: `${nights}, средний чек ${formatCurrency(stats.averageCheck)}.`,
    when
  }
}

function guestLedger(stats: UserActivityStats): LedgerRow[] {
  return [
    {
      label: 'Все брони',
      value: formatNumber(stats.bookingsCount)
    },
    {
      label: 'Подтверждено',
      value: formatNumber(stats.confirmedBookingsCount)
    },
    {
      label: 'Ожидают',
      value: formatNumber(stats.pendingCount),
      attention: stats.pendingCount > 0
    },
    {
      label: 'Отменено',
      value: formatNumber(stats.cancelledCount)
    }
  ]
}

function buildOwnerFigure(stats: UserOwnerStats): Figure {
  const objects = `${formatNumber(stats.listingsCount)} ${plural(
    stats.listingsCount,
    'объект',
    'объекта',
    'объектов'
  )}`

  if (stats.confirmedBookingsCount === 0) {
    return {
      value: formatCurrency(0),
      note: `${objects}. Подтверждённых и завершённых броней пока нет.`
    }
  }

  return {
    value: formatCurrency(stats.profit),
    note: `${objects}. Прибыль — 10% от подтверждённых и завершённых броней.`
  }
}

function ownerLedger(stats: UserOwnerStats): LedgerRow[] {
  return [
    {
      label: 'Брони по объектам',
      value: formatNumber(stats.bookingsCount)
    },
    {
      label: 'Подтверждено и завершено',
      value: formatNumber(stats.confirmedBookingsCount)
    },
    {
      label: 'Оборот',
      value: formatCurrency(stats.confirmedBookingsSum)
    },
    {
      label: 'Средний чек',
      value: formatCurrency(stats.averageCheck)
    }
  ]
}

function buildManagerFigure(stats: UserManagerKpi): Figure {
  return {
    value: formatCurrency(stats.profit),
    note: describeMonthChange(stats.currentMonthProfit, stats.previousMonthProfit)
  }
}

function managerLedger(stats: UserManagerKpi): LedgerRow[] {
  return [
    {
      label: 'Обработано',
      value: formatNumber(stats.processedCount)
    },
    {
      label: 'Доля среди менеджеров',
      value: formatPercent(stats.teamShareRate)
    },
    {
      label: 'Объекты в ведении',
      value: formatNumber(stats.listingsCount)
    },
    {
      label: 'Очередь',
      value: formatNumber(stats.pendingCount),
      attention: stats.pendingCount > 0
    },
    {
      label: 'Конверсия',
      value: formatPercent(stats.conversionRate)
    },
    {
      label: 'Средний чек',
      value: formatCurrency(stats.averageCheck)
    },
    {
      label: 'Оборот',
      value: formatCurrency(stats.confirmedBookingsSum)
    },
    {
      label: 'Ночи',
      value: formatNumber(stats.nightsCount)
    },
    {
      label: 'Отмены',
      value: formatPercent(stats.cancellationRate)
    },
    {
      label: 'Ближайшие заезды',
      value: formatNumber(stats.upcomingCount)
    }
  ]
}

function describeMonthChange(current: number, previous: number) {
  if (current === 0 && previous === 0) {
    return 'За этот и прошлый месяц прибыли нет.'
  }

  const currentText = formatCurrency(current)
  const previousText = formatCurrency(previous)

  if (current === previous) {
    return `В этом месяце прибыль ${currentText}, как и в прошлом.`
  }

  const direction = current > previous
    ? 'больше'
    : 'меньше'

  return `В этом месяце прибыль ${currentText}, это на ${formatCurrency(Math.abs(current - previous))} ${direction}, чем в прошлом (${previousText}).`
}
</script>

<template>
  <div class="dossier-analytics">
    <section v-if="showsKpi && managerFigure && analytics.managerKpi" class="dossier-block">
      <h2 v-if="!section">
        Показатели
      </h2>
      <p class="dossier-note">
        Обработанные — брони со статусом «Подтверждено». Прибыль — 10% от их суммы, как в статистике
        сайта. Оборот — полная сумма этих броней. Доля считается среди менеджеров и администраторов.
      </p>
      <p class="figure">
        {{ managerFigure.value }}
      </p>
      <p class="figure-note">
        {{ managerFigure.note }}
      </p>
      <dl class="ledger">
        <div
          v-for="row in managerRows"
          :key="row.label"
          class="ledger__cell"
          :class="{ 'is-attention': row.attention }"
        >
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>

      <div class="months-block">
        <h3>Прибыль за полгода</h3>
        <ul class="months">
          <li
            v-for="(month, index) in analytics.managerKpi.months"
            :key="`${month.label}-${index}`"
            class="months__row"
            :class="{ 'is-current': index === analytics.managerKpi.months.length - 1 }"
          >
            <span class="months__label">{{ month.label }}</span>
            <span class="months__track" aria-hidden="true">
              <span
                v-if="month.profit > 0"
                class="months__fill"
                :style="{ width: barWidth(month.profit) }"
              />
            </span>
            <span class="months__value" :title="monthDetail(month)">{{
              compactMoney(month.profit)
            }}</span>
          </li>
        </ul>
      </div>
    </section>

    <section v-if="showsTrips" class="dossier-block">
      <h2 v-if="!section">
        Поездки
      </h2>
      <p class="dossier-note">
        Считаются брони, где этот человек указан гостем.
      </p>
      <p class="figure">
        {{ guestFigure.value }}
      </p>
      <p class="figure-note">
        {{ guestFigure.note }}
      </p>
      <p v-if="guestFigure.when" class="figure-when">
        {{ guestFigure.when }}
      </p>
      <dl class="ledger">
        <div
          v-for="row in guestRows"
          :key="row.label"
          class="ledger__cell"
          :class="{ 'is-attention': row.attention }"
        >
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>
    </section>

    <section v-if="showsOwner && ownerFigure" class="dossier-block">
      <h2 v-if="!section">
        Как владелец
      </h2>
      <p class="dossier-note">
        Брони по объектам, которые числятся на этом пользователе.
      </p>
      <p class="figure">
        {{ ownerFigure.value }}
      </p>
      <p class="figure-note">
        {{ ownerFigure.note }}
      </p>
      <dl class="ledger">
        <div v-for="row in ownerRows" :key="row.label" class="ledger__cell">
          <dt>{{ row.label }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>
    </section>
  </div>
</template>

<style scoped>
  .dossier-analytics {
    margin-top: 8px;
  }

  .dossier-block + .dossier-block {
    margin-top: 28px;
    padding-top: 28px;
    border-top: 1px solid var(--color-neutral-200);
  }

  .dossier-block h2 {
    margin: 0;
    font-size: 1.3rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.2;
  }

  .dossier-note,
  .figure-note {
    max-width: 38rem;
    margin: 6px 0 0;
    color: color-mix(in srgb, var(--color-secondary-900) 72%, transparent);
    font-size: 0.92rem;
    line-height: 1.45;
  }

  .dossier-block > .dossier-note:first-child {
    margin-top: 0;
  }

  .figure {
    margin: 14px 0 0;
    font-size: clamp(1.75rem, 7vw, 2.2rem);
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.035em;
    line-height: 1.05;
  }

  .figure-note {
    margin-top: 8px;
  }

  .figure-when {
    margin: 6px 0 0;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .ledger {
    display: grid;
    grid-template-columns: 1fr 1fr;
    margin: 14px 0 0;
    border-top: 1px solid var(--color-neutral-200);
  }

  .ledger__cell {
    display: flex;
    min-width: 0;
    flex-direction: column;
    justify-content: space-between;
    gap: 3px;
    padding: 12px 14px 12px 0;
    border-bottom: 1px solid var(--color-neutral-200);
  }

  .ledger__cell:nth-child(even) {
    padding-right: 0;
    padding-left: 14px;
    border-left: 1px solid var(--color-neutral-200);
  }

  .ledger__cell:last-child:nth-child(odd) {
    grid-column: 1 / -1;
    padding-right: 0;
    padding-left: 0;
    border-left: 0;
  }

  .ledger__cell dt {
    margin: 0;
    color: color-mix(in srgb, var(--color-secondary-900) 72%, transparent);
    font-size: 0.84rem;
    font-weight: 400;
    line-height: 1.35;
  }

  .ledger__cell dd {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
  }

  .ledger__cell.is-attention dd {
    color: #8a4b08;
  }

  .months-block {
    margin-top: 22px;
  }

  .months-block h3 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    line-height: 1.3;
  }

  .months {
    display: flex;
    flex-direction: column;
    gap: 9px;
    margin: 14px 0 0;
    padding: 0;
    list-style: none;
  }

  .months__row {
    display: grid;
    grid-template-columns: 2.6rem minmax(0, 1fr) auto;
    gap: 10px;
    align-items: center;
    min-height: 22px;
  }

  .months__label {
    color: color-mix(in srgb, var(--color-secondary-900) 72%, transparent);
    font-size: 0.84rem;
    line-height: 1;
  }

  .months__track {
    height: 7px;
    overflow: hidden;
    border-radius: 999px;
    background: color-mix(in srgb, var(--color-secondary-900) 8%, transparent);
  }

  .months__fill {
    display: block;
    height: 100%;
    border-radius: inherit;
    background: color-mix(in srgb, var(--color-primary-700) 38%, transparent);
  }

  .months__row.is-current .months__fill {
    background: var(--color-primary-700);
  }

  .months__row.is-current .months__label,
  .months__row.is-current .months__value {
    color: var(--color-secondary-900);
    font-weight: 600;
  }

  .months__value {
    color: color-mix(in srgb, var(--color-secondary-900) 72%, transparent);
    font-size: 0.84rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    line-height: 1;
    text-align: right;
    white-space: nowrap;
  }

  @media (min-width: 720px) {
    .ledger__cell {
      flex-direction: row;
      align-items: baseline;
      justify-content: space-between;
      gap: 12px 16px;
      padding-right: 18px;
    }

    .ledger__cell:nth-child(even) {
      padding-left: 18px;
    }

    .ledger__cell dd {
      margin: 0;
      text-align: right;
    }
  }

  @media (max-width: 359px) {
    .ledger {
      grid-template-columns: 1fr;
    }

    .ledger__cell,
    .ledger__cell:nth-child(even) {
      padding-right: 0;
      padding-left: 0;
      border-left: 0;
    }
  }
</style>
