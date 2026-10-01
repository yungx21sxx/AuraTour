<script setup lang="ts">
  import { mdiCalendarCheck, mdiCurrencyRub, mdiFileDocumentOutline, mdiWhatsapp } from '@mdi/js';
  import type {
    StatisticsMetrics,
    StatisticsMonthlyPoint,
  } from '~/modules/Admin/Statistics/types/statistics.types';

  const props = defineProps<{
    metrics: StatisticsMetrics;
    summaryCharts: StatisticsMonthlyPoint[];
  }>();

  interface SummaryChartItem {
    key: 'submits' | 'bookings' | 'whatsup' | 'revenue';
    title: string;
    value: string;
    icon: string;
    color: string;
    cardClass: string;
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
      cardClass: string;
      iconClass: string;
      total: number;
    }> = [
      {
        key: 'submits',
        title: 'Всего заявок',
        icon: mdiFileDocumentOutline,
        color: '#f59e0b',
        gradient: ['#f59e0b88', '#f59e0b12'],
        cardClass: 'border-amber-200 bg-amber-50/80',
        iconClass: 'bg-amber-100 text-amber-700',
        total: props.metrics.submits,
      },
      {
        key: 'bookings',
        title: 'Всего броней',
        icon: mdiCalendarCheck,
        color: '#10b981',
        gradient: ['#10b98188', '#10b98112'],
        cardClass: 'border-emerald-200 bg-emerald-50/80',
        iconClass: 'bg-emerald-100 text-emerald-700',
        total: props.metrics.bookings,
      },
      {
        key: 'whatsup',
        title: 'Мессенджереры или звонки',
        icon: mdiWhatsapp,
        color: '#0ea5e9',
        gradient: ['#0ea5e988', '#0ea5e912'],
        cardClass: 'border-sky-200 bg-sky-50/80',
        iconClass: 'bg-sky-100 text-sky-700',
        total: props.metrics.whatsup,
      },
      {
        key: 'revenue',
        title: 'Общая прибыль',
        icon: mdiCurrencyRub,
        color: '#8b5cf6',
        gradient: ['#8b5cf688', '#8b5cf612'],
        cardClass: 'border-violet-200 bg-violet-50/80',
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
          axisLabel:
            points[index]?.month.length === 10
              ? (labels[index]?.split('–')[0] ?? 'Нет данных')
              : (labels[index] ?? 'Нет данных'),
          value,
        })),
        peakLabel: peakPoint
          ? `${peakPoint.label}: ${formatMetricValue(item.key, peakPoint[item.key])}`
          : 'Нет данных',
        xTicks: Array.from({ length: Math.max(labels.length, 1) }, (_, index) => index),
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
    <div class="mb-4 text-center">
      <h3 class="text-2xl font-bold text-slate-900">Общая статистика</h3>
      <p class="mt-1 text-sm text-slate-500">Динамика по дням или месяцам, до 10 интервалов</p>
    </div>

    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div v-for="item in summaryChartItems" :key="item.key">
        <v-card
          :class="[
            'rounded-3xl border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg',
            item.cardClass,
          ]"
          elevation="0"
        >
          <v-card-text class="p-6">
            <div class="flex align-center justify-between mb-4">
              <div>
                <div class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                  {{ item.title }}
                </div>
                <div class="mt-2 text-3xl font-bold text-slate-900">{{ item.value }}</div>
                <div class="mt-1 text-sm text-slate-500">Пиковый период: {{ item.peakLabel }}</div>
              </div>
              <v-avatar :class="['shrink-0', item.iconClass]" size="48">
                <v-icon :icon="item.icon"></v-icon>
              </v-avatar>
            </div>

            <div class="relative mt-4 pb-2">
              <LineChart
                :data="item.chartData"
                :categories="item.categories"
                :height="300"
                :hide-legend="true"
                :x-explicit-ticks="item.xTicks"
                x-label="Период"
                :y-label="item.title"
                :x-formatter="
                  (_tick: number | Date, index?: number) =>
                    item.chartData[index ?? 0]?.axisLabel ?? ''
                "
                :y-formatter="
                  (value: number | Date) => formatMetricValue(item.key, Number(value || 0))
                "
                :tooltip-title-formatter="(point) => point.label"
              />
            </div>
          </v-card-text>
        </v-card>
      </div>
    </div>
  </div>
</template>
