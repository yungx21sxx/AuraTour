<script setup lang="ts">
  import type { StatisticsCity } from '~/modules/Admin/Statistics/types/statistics.types';

  const props = defineProps<{
    cities: StatisticsCity[];
  }>();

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
  <section class="mt-10">
    <div class="mb-6 text-center">
      <h3 class="text-2xl font-bold text-slate-900">Структура выручки</h3>
      <p class="mt-1 text-sm text-slate-500">Распределение прибыли по городам и типам жилья</p>
    </div>

    <div class="grid grid-cols-1 gap-8 xl:grid-cols-2">
      <div v-for="item in charts" :key="item.key">
        <div class="mb-4">
          <div class="text-base font-semibold text-slate-900">{{ item.title }}</div>
          <p class="mt-1 text-sm text-slate-500">{{ item.description }}</p>
        </div>

        <DonutChart
          v-if="item.chart.data.length"
          :data="item.chart.data"
          name-key="name"
          value-key="value"
          :categories="item.chart.categories"
          :height="280"
          :arc-width="42"
          :pad-angle="2"
          :tooltip-title-formatter="
            (point: { name: string; value: number }) =>
              `${point.name}: ${currencyFormatter.format(point.value)}`
          "
        />
        <p v-else class="text-sm text-slate-500">Нет выручки за выбранный период</p>
      </div>
    </div>
  </section>
</template>
