<script setup lang="ts">
    import { computed } from 'vue';
  import { useMediaQuery } from '@vueuse/core';
    import type {
    StatisticsCity,
    StatisticsMetrics,
    StatisticsMonthlyPoint,
  } from '~/modules/Admin/Statistics/types/statistics.types';

  const smAndDown = useMediaQuery('(max-width: 959px)');

  const props = defineProps<{
    cities: StatisticsCity[];
    metrics: StatisticsMetrics;
    summaryCharts: StatisticsMonthlyPoint[];
  }>();

  const currencyFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
  });

  const percentFormatter = new Intl.NumberFormat('ru-RU', {
    maximumFractionDigits: 1,
  });

  function formatCurrency(value: number) {
    return currencyFormatter.format(value);
  }

  function formatPercent(value: number) {
    return `${percentFormatter.format(value)}%`;
  }

  function getPeriodDelta<T extends keyof StatisticsMetrics>(
    points: StatisticsMonthlyPoint[],
    key: T,
  ) {
    const current = points[points.length - 1];
    const previous = points[points.length - 2];

    if (!current || !previous) {
      return 'Недостаточно данных';
    }

    const diff = current[key] - previous[key];
    const sign = diff > 0 ? '+' : '';
    const formattedValue = key === 'revenue' ? formatCurrency(diff) : `${sign}${diff}`;

    return `${current.label} к ${previous.label}: ${formattedValue}`;
  }

  const insights = computed(() => {
    const conversion =
      props.metrics.submits > 0 ? (props.metrics.bookings / props.metrics.submits) * 100 : 0;
    const averageBookingRevenue =
      props.metrics.bookings > 0 ? props.metrics.revenue / props.metrics.bookings : 0;
    const topRevenueCity = [...props.cities].sort(
      (a, b) => b.metrics.revenue - a.metrics.revenue,
    )[0];
    const topDemandCity = [...props.cities].sort(
      (a, b) => b.metrics.submits - a.metrics.submits,
    )[0];
    const bestRevenuePeriod = [...props.summaryCharts].sort((a, b) => b.revenue - a.revenue)[0];
    const strongestWhatsAppPeriod = [...props.summaryCharts].sort(
      (a, b) => b.whatsup - a.whatsup,
    )[0];

    return [
      {
        title: 'Конверсия в бронь',
        value: formatPercent(conversion),
        description: `${props.metrics.bookings} броней из ${props.metrics.submits} заявок`,
        icon: 'i-lucide-percent',
        iconClass: 'bg-amber-100 text-amber-700',
      },
      {
        title: 'Средняя прибыль с брони',
        value: formatCurrency(averageBookingRevenue),
        description: 'Средний доход на одну подтвержденную бронь',
        icon: 'i-lucide-russian-ruble',
        iconClass: 'bg-violet-100 text-violet-700',
      },
      {
        title: 'Лидер по прибыли',
        value: topRevenueCity?.cityName ?? 'Нет данных',
        description: topRevenueCity
          ? `${formatCurrency(topRevenueCity.metrics.revenue)} за период`
          : 'Нет данных за выбранный период',
        icon: 'i-lucide-building',
        iconClass: 'bg-sky-100 text-sky-700',
      },
      {
        title: 'Лидер по спросу',
        value: topDemandCity?.cityName ?? 'Нет данных',
        description: topDemandCity
          ? `${topDemandCity.metrics.submits} заявок за период`
          : 'Нет данных за выбранный период',
        icon: 'i-lucide-trending-up',
        iconClass: 'bg-emerald-100 text-emerald-700',
      },
      {
        title: 'Лучший период по прибыли',
        value: bestRevenuePeriod?.label ?? 'Нет данных',
        description: bestRevenuePeriod
          ? `${formatCurrency(bestRevenuePeriod.revenue)} и ${getPeriodDelta(props.summaryCharts, 'revenue')}`
          : 'Нет данных за выбранный период',
        icon: 'i-lucide-circle-star',
        iconClass: 'bg-rose-100 text-rose-700',
      },
      {
        title: 'Пик звонков или мессенджеров',
        value: strongestWhatsAppPeriod?.label ?? 'Нет данных',
        description: strongestWhatsAppPeriod
          ? `${strongestWhatsAppPeriod.whatsup} переходов, ${getPeriodDelta(props.summaryCharts, 'whatsup')}`
          : 'Нет данных за выбранный период',
        icon: 'i-lucide-chart-line',
        iconClass: 'bg-cyan-100 text-cyan-700',
      },
    ];
  });
</script>

<template>
  <section class="mt-8">
    <div class="mb-4">
      <h3 class="text-lg font-bold text-slate-900 sm:text-2xl">Выжимки</h3>
      <p class="mt-1 text-xs text-slate-500 sm:text-sm">
        Короткие выводы по периоду на основе общей статистики, городов и динамики
      </p>
    </div>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <div
        v-for="item in insights"
        :key="item.title"
        class="rounded-3xl border border-slate-200 bg-white/90 p-4 shadow-sm sm:p-5"
      >
        <div class="flex items-start gap-3 sm:gap-4">
          <UAvatar
            :class="[
              'inline-flex shrink-0 items-center justify-center',
              item.iconClass,
              smAndDown ? 'size-9' : 'size-11',
            ]"
          >
            <UIcon :name="item.icon" class="size-6" />
          </UAvatar>

          <div class="min-w-0">
            <div
              class="text-[11px] font-semibold uppercase tracking-normal text-slate-500 sm:text-xs sm:tracking-[0.18em]"
            >
              {{ item.title }}
            </div>
            <div class="mt-1 break-words text-lg font-bold text-slate-900 sm:mt-2 sm:text-xl">
              {{ item.value }}
            </div>
            <p class="mt-1 text-xs leading-5 text-slate-500 sm:mt-2 sm:text-sm sm:leading-6">
              {{ item.description }}
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>
