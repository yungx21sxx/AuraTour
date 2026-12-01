<script setup lang="ts">
  import { useMediaQuery } from '@vueuse/core';
  import type { StatisticsCity } from '~/modules/Admin/Statistics/types/statistics.types';

  const props = defineProps<{
    cities: StatisticsCity[];
  }>();
  const smAndDown = useMediaQuery('(max-width: 959px)');
  const chartHeight = computed(() => (smAndDown.value ? 188 : 260));
  const chartRadius = computed(() => (smAndDown.value ? 68 : 96));

  const palette = [
    '#8b5cf6',
    '#10b981',
    '#f59e0b',
    '#0ea5e9',
    '#ef4444',
    '#14b8a6',
    '#6366f1',
    '#ec4899',
    '#84cc16',
    '#f97316',
  ];

  const currencyFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
  });

  interface RevenueSlice {
    name: string;
    value: number;
  }

  function buildChart(slices: RevenueSlice[]) {
    const positive = slices
      .filter((slice) => slice.value > 0)
      .sort((left, right) => right.value - left.value);
    const visible = positive.slice(0, 8);
    const rest = positive.slice(8);

    if (rest.length > 0) {
      visible.push({
        name: 'Остальные',
        value: rest.reduce((sum, slice) => sum + slice.value, 0),
      });
    }

    return {
      data: visible,
      categories: Object.fromEntries(
        visible.map((slice, index) => [
          String(index),
          {
            name: slice.name,
            color: palette[index % palette.length],
          },
        ]),
      ),
    };
  }

  const cityChart = computed(() =>
    buildChart(
      props.cities.map((city) => ({
        name: city.cityName,
        value: city.metrics.revenue,
      })),
    ),
  );

  const listingTypeChart = computed(() => {
    const totals = new Map<string, number>();

    for (const city of props.cities) {
      for (const listingType of city.listingTypes) {
        totals.set(
          listingType.listingType,
          (totals.get(listingType.listingType) ?? 0) + listingType.metrics.revenue,
        );
      }
    }

    return buildChart(
      [...totals.entries()].map(([name, value]) => ({
        name,
        value,
      })),
    );
  });

  const charts = computed(() => [
    {
      key: 'cities',
      title: 'Выручка по городам',
      description: 'Доля прибыли каждого города в выбранном периоде',
      chart: cityChart.value,
    },
    {
      key: 'listing-types',
      title: 'Выручка по типам жилья',
      description: 'Доля прибыли каждого типа жилья по всем городам',
      chart: listingTypeChart.value,
    },
  ]);
</script>

<template>
  <section class="mt-6 sm:mt-10">
    <div class="mb-4 text-center sm:mb-6">
      <h3 class="text-lg font-bold text-slate-900 sm:text-2xl">Структура выручки</h3>
      <p class="mt-1 text-xs text-slate-500 sm:text-sm">
        Распределение прибыли по городам и типам жилья
      </p>
    </div>

    <div class="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <div v-for="item in charts" :key="item.key">
        <div class="mb-2 sm:mb-4">
          <div class="text-sm font-semibold text-slate-900 sm:text-base">{{ item.title }}</div>
          <p class="mt-1 text-xs text-slate-500 sm:text-sm">{{ item.description }}</p>
        </div>

        <template v-if="item.chart.data.length">
          <DonutChart
            :data="item.chart.data"
            name-key="name"
            value-key="value"
            :categories="item.chart.categories"
            :height="chartHeight"
            :radius="chartRadius"
            :arc-width="smAndDown ? 28 : 36"
            :pad-angle="2"
            :hide-legend="true"
            :tooltip-title-formatter="
              (point: { name: string; value: number }) =>
                `${point.name}: ${currencyFormatter.format(point.value)}`
            "
          />
          <ul class="statistics-donut__legend">
            <li v-for="(slice, index) in item.chart.data" :key="slice.name">
              <span
                class="statistics-donut__swatch"
                :style="{ background: palette[index % palette.length] }"
              />
              <span class="min-w-0">{{ slice.name }}</span>
              <span class="statistics-donut__value">{{
                currencyFormatter.format(slice.value)
              }}</span>
            </li>
          </ul>
        </template>
        <p v-else class="text-sm text-slate-500">Нет выручки за выбранный период</p>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
  .statistics-donut__legend {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
  }

  .statistics-donut__legend li {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    max-width: 100%;
    color: #334155;
    font-size: 13px;
    line-height: 1.3;
  }

  .statistics-donut__swatch {
    width: 8px;
    height: 8px;
    flex: none;
    border-radius: 999px;
  }

  .statistics-donut__value {
    color: #64748b;
    white-space: nowrap;
  }
</style>
