<script setup lang="ts">
    import { useMediaQuery } from '@vueuse/core';
    import type {
    StatisticsMetrics,
    StatisticsMonthlyPoint,
  } from '~/modules/Admin/Statistics/types/statistics.types';

  const props = defineProps<{
    metrics: StatisticsMetrics;
    summaryCharts: StatisticsMonthlyPoint[];
  }>();
  const smAndDown = useMediaQuery('(max-width: 959px)');

  interface SummaryChartItem {
    key: 'submits' | 'bookings' | 'whatsup' | 'revenue';
    title: string;
    value: string;
    icon: string;
    color: string;
    iconClass: string;
    chartData: Array<{
      label: string;
      axisLabel: string;
      value: number;
    }>;
    peakLabel: string;
    xTicks: number[];
    categories: {
      value: {
        name: string;
        color: string;
      };
    };
  }

  const currencyFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
  });

  function formatMetricValue(key: SummaryChartItem['key'], value: number) {
    return key === 'revenue' ? currencyFormatter.format(value) : String(value);
  }

  function formatPeriodDate(value: string) {
    const [year, month, day] = value.split('-');

    return day ? `${day}.${month}.${year?.slice(-2)}` : `${month}.${year?.slice(-2)}`;
  }

  function getXTicks(length: number, maxTicks: number) {
    const count = Math.min(length, maxTicks);

    return Array.from({ length: count }, (_, index) =>
      count === 1 ? 0 : Math.round((index * (length - 1)) / (count - 1)),
    );
  }

  function groupChartPoints(points: StatisticsMonthlyPoint[], groupsCount = 10) {
    if (points.length <= groupsCount) {
      return points;
    }

    const groupedPoints: StatisticsMonthlyPoint[] = [];

    for (let groupIndex = 0; groupIndex < groupsCount; groupIndex += 1) {
      const startIndex = Math.floor((groupIndex * points.length) / groupsCount);
      const endIndex = Math.floor(((groupIndex + 1) * points.length) / groupsCount);
      const chunk = points.slice(startIndex, endIndex);
      const firstPoint = chunk[0];
      const lastPoint = chunk[chunk.length - 1];

      if (!firstPoint || !lastPoint) {
        continue;
      }

      groupedPoints.push({
        month: firstPoint.month,
        label:
          firstPoint.label === lastPoint.label
            ? firstPoint.label
            : `${firstPoint.label} - ${lastPoint.label}`,
        submits: chunk.reduce((sum, point) => sum + point.submits, 0),
        bookings: chunk.reduce((sum, point) => sum + point.bookings, 0),
        whatsup: chunk.reduce((sum, point) => sum + point.whatsup, 0),
        revenue: Math.round(chunk.reduce((sum, point) => sum + point.revenue, 0) * 100) / 100,
      });
    }

    return groupedPoints;
  }

  const summaryChartItems = computed<SummaryChartItem[]>(() => {
    const metricsMap: Array<{
      key: SummaryChartItem['key'];
      title: string;
      icon: string;
      color: string;
      gradient: [string, string];
      iconClass: string;
      total: number;
    }> = [
      {
        key: 'submits',
        title: 'Всего заявок',
        icon: 'i-lucide-file-text',
        color: '#f59e0b',
        gradient: ['#f59e0b88', '#f59e0b12'],
        iconClass: 'bg-amber-100 text-amber-700',
        total: props.metrics.submits,
      },
      {
        key: 'bookings',
        title: 'Всего броней',
        icon: 'i-lucide-calendar-check',
        color: '#10b981',
        gradient: ['#10b98188', '#10b98112'],
        iconClass: 'bg-emerald-100 text-emerald-700',
        total: props.metrics.bookings,
      },
      {
        key: 'whatsup',
        title: 'Мессенджереры или звонки',
        icon: 'i-lucide-message-circle',
        color: '#0ea5e9',
        gradient: ['#0ea5e988', '#0ea5e912'],
        iconClass: 'bg-sky-100 text-sky-700',
        total: props.metrics.whatsup,
      },
      {
        key: 'revenue',
        title: 'Общая прибыль',
        icon: 'i-lucide-russian-ruble',
        color: '#8b5cf6',
        gradient: ['#8b5cf688', '#8b5cf612'],
        iconClass: 'bg-violet-100 text-violet-700',
        total: props.metrics.revenue,
      },
    ];

    return metricsMap.map((item) => {
      const points = groupChartPoints(props.summaryCharts);
      const peakPoint = [...points].sort((a, b) => b[item.key] - a[item.key])[0];
      const series = points.length > 0 ? points.map((point) => point[item.key]) : [0];
      const labels = points.length > 0 ? points.map((point) => point.label) : ['Нет данных'];

      return {
        ...item,
        value: formatMetricValue(item.key, item.total),
        chartData: series.map((value, index) => ({
          label: labels[index] ?? 'Нет данных',
          axisLabel: points[index] ? formatPeriodDate(points[index].month) : 'Нет данных',
          value,
        })),
        peakLabel: peakPoint
          ? `${peakPoint.label}: ${formatMetricValue(item.key, peakPoint[item.key])}`
          : 'Нет данных',
        xTicks: getXTicks(Math.max(labels.length, 1), smAndDown.value ? 7 : 10),
        categories: {
          value: {
            name: item.title,
            color: item.color,
          },
        },
      };
    });
  });
</script>

<template>
  <div class="mb-8">
    <div class="mb-5 text-center sm:mb-8">
      <h3 class="text-lg font-bold text-slate-900 sm:text-2xl">Общая статистика</h3>
      <p class="mt-1 text-xs text-slate-500 sm:text-sm">
        Динамика по дням или месяцам, до 10 интервалов
      </p>
    </div>

    <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <div v-for="item in summaryChartItems" :key="item.key">
        <div class="mb-4 flex items-center justify-between">
          <div>
            <div
              class="text-[11px] font-semibold uppercase tracking-normal text-slate-500 sm:text-xs sm:tracking-[0.18em]"
            >
              {{ item.title }}
            </div>
            <div class="mt-1 text-xl font-bold text-slate-900 sm:mt-2 sm:text-3xl">
              {{ item.value }}
            </div>
            <div class="mt-1 text-xs text-slate-500 sm:text-sm">
              Пиковый период: {{ item.peakLabel }}
            </div>
          </div>
          <UAvatar
            :class="['inline-flex size-12 shrink-0 items-center justify-center', item.iconClass]"
          >
            <UIcon :name="item.icon" class="size-6" />
          </UAvatar>
        </div>

        <div class="relative mt-4 overflow-hidden pb-2">
          <AreaChart
            :data="item.chartData"
            :categories="item.categories"
            :height="smAndDown ? 200 : 300"
            :padding="{ top: 12, right: 24, bottom: 36, left: 8 }"
            :hide-legend="true"
            :x-explicit-ticks="item.xTicks"
            x-label="Период"
            :x-formatter="
              (_tick: number | Date, index?: number) => item.chartData[index ?? 0]?.axisLabel ?? ''
            "
            :y-formatter="(value: number | Date) => formatMetricValue(item.key, Number(value || 0))"
            :tooltip-title-formatter="(point) => point.label"
          />
        </div>
      </div>
    </div>
  </div>
</template>
