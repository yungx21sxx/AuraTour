<script setup lang="ts">
  import {
    mdiArrowDown,
    mdiArrowUp,
    mdiCalendarCheck,
    mdiCurrencyRub,
    mdiFileDocumentOutline,
    mdiWhatsapp,
  } from '@mdi/js';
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
    gradient: [string, string];
    cardClass: string;
    iconClass: string;
    series: number[];
    peakLabel: string;
    months: string[];
    trends: Array<'up' | 'down'>;
    chartWidth: number;
  }

  const currencyFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
  });

  function formatMetricValue(key: SummaryChartItem['key'], value: number) {
    return key === 'revenue' ? currencyFormatter.format(value) : String(value);
  }

  function getTrendValues(points: StatisticsMonthlyPoint[], key: SummaryChartItem['key']) {
    return points.map((point, index) => {
      if (index === 0) {
        return 'up' as const;
      }

      const previousPoint = points[index - 1];
      return previousPoint && point[key] >= previousPoint[key]
        ? ('up' as const)
        : ('down' as const);
    });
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
      const points = props.summaryCharts;
      const peakPoint = [...points].sort((a, b) => b[item.key] - a[item.key])[0];
      const series = points.length > 0 ? points.map((point) => point[item.key]) : [0];
      const months = points.length > 0 ? points.map((point) => point.label) : ['Нет данных'];
      const trends =
        points.length > 0 ? getTrendValues(points, item.key) : (['up'] as Array<'up' | 'down'>);
      const chartWidth = Math.max(420, series.length * 64 * 2);

      return {
        ...item,
        value: formatMetricValue(item.key, item.total),
        series,
        months,
        trends,
        peakLabel: peakPoint
          ? `${peakPoint.label}: ${formatMetricValue(item.key, peakPoint[item.key])}`
          : 'Нет данных',
        chartWidth,
      };
    });
  });
</script>

<template>
  <div class="mb-8">
    <div class="mb-4 text-center">
      <h3 class="text-2xl font-bold text-slate-900">Общая статистика</h3>
      <p class="mt-1 text-sm text-slate-500">Помесячная динамика с группировкой до 7 интервалов</p>
    </div>

    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div v-for="item in summaryChartItems" :key="item.key">
        <v-card
          :class="[
            'rounded-3xl border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg',
            item.cardClass,
          ]"
          elevation="0"
        >
          <v-card-text class="p-6">
            <div class="d-flex align-center justify-space-between mb-4">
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

            <div class="relative mt-4 overflow-x-auto pb-2">
              <v-sparkline
                :gradient="item.gradient"
                :model-value="item.series"
                :tooltip="{
                  class: 'rounded-2xl border border-slate-200 bg-white/95 shadow-xl backdrop-blur',
                }"
                :color="item.color"
                :width="item.chartWidth"
                class="mb-n1"
                height="350"
                line-width="1"
                marker-size="10"
                marker-stroke="#ffffff"
                min="0"
                auto-draw
                fill
                inset
                interactive
                show-markers
                smooth
              >
                <template #tooltip="{ index, value }">
                  <v-list-item density="compact" lines="two" class="min-w-[220px] px-0">
                    <template #prepend>
                      <v-avatar
                        :color="item.trends[index] === 'up' ? 'success' : 'warning'"
                        variant="tonal"
                        size="36"
                      >
                        <v-icon
                          :icon="item.trends[index] === 'up' ? mdiArrowUp : mdiArrowDown"
                        ></v-icon>
                      </v-avatar>
                    </template>

                    <div class="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {{ item.months[index] }}
                    </div>
                    <div class="text-base font-semibold text-slate-900">
                      {{ formatMetricValue(item.key, Number(value || 0)) }}
                    </div>
                  </v-list-item>
                </template>
              </v-sparkline>
            </div>
          </v-card-text>
        </v-card>
      </div>
    </div>
  </div>
</template>
