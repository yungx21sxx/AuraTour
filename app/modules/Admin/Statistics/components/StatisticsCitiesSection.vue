<script setup lang="ts">
  import StatisticsInsightsSection from '~/modules/Admin/Statistics/components/StatisticsInsightsSection.vue';
  import StatisticsRevenueCharts from '~/modules/Admin/Statistics/components/StatisticsRevenueCharts.vue';
  import StatisticsSummaryCards from '~/modules/Admin/Statistics/components/StatisticsSummaryCards.vue';
  import type {
    StatisticsCity,
    StatisticsMetrics,
    StatisticsMonthlyPoint,
  } from '~/modules/Admin/Statistics/types/statistics.types';

  const props = defineProps<{
    cities: StatisticsCity[];
    loading: boolean;
    metrics: StatisticsMetrics;
    summaryCharts: StatisticsMonthlyPoint[];
  }>();

  const currencyFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
  });

  const cityMetricCards: Array<{
    key: keyof StatisticsMetrics;
    title: string;
  }> = [
    { key: 'submits', title: 'Заявки' },
    { key: 'bookings', title: 'Брони' },
    { key: 'whatsup', title: 'WhatsApp' },
    { key: 'revenue', title: 'Прибыль' },
  ];

  function formatMetricValue(key: keyof StatisticsMetrics, value: number) {
    return key === 'revenue' ? currencyFormatter.format(value) : String(value);
  }
</script>

<template>
  <div class="mt-8">
    <div v-if="loading" class="mb-4 flex justify-center py-8">
      <v-progress-circular indeterminate color="primary"></v-progress-circular>
    </div>

    <StatisticsSummaryCards v-if="!loading" :metrics="metrics" :summary-charts="summaryCharts" />
    <StatisticsRevenueCharts v-if="!loading" :cities="cities" />
    <StatisticsInsightsSection
      v-if="!loading"
      :cities="cities"
      :metrics="metrics"
      :summary-charts="summaryCharts"
    />

    <section v-if="!loading && cities.length > 0" class="mt-6">
      <div class="mb-6 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 class="text-lg font-bold text-slate-900 sm:text-2xl">Статистика по городам</h3>
          <p class="mt-1 text-xs text-slate-500 sm:text-sm">
            Сводка по каждому городу и детализация по типам жилья
          </p>
        </div>

        <v-chip color="primary" variant="tonal" size="small">
          {{ props.cities.length }} городов в выборке
        </v-chip>
      </div>

      <v-expansion-panels class="city-list" variant="accordion" multiple>
        <v-expansion-panel
          v-for="city in props.cities"
          :key="city.cityName"
          class="city-panel"
          elevation="0"
        >
          <v-expansion-panel-title class="city-panel__title">
            <span class="city-head">
              <span class="city-head__name">{{ city.cityName }}</span>
              <span class="city-head__profit">
                {{ formatMetricValue('revenue', city.metrics.revenue) }}
              </span>
            </span>
          </v-expansion-panel-title>

          <v-expansion-panel-text>
            <dl class="city-metrics">
              <div
                v-for="metricCard in cityMetricCards"
                :key="`${city.cityName}-${metricCard.key}`"
              >
                <dt>{{ metricCard.title }}</dt>
                <dd>{{ formatMetricValue(metricCard.key, city.metrics[metricCard.key]) }}</dd>
              </div>
            </dl>

            <div v-if="city.listingTypes.length > 0" class="city-types">
              <h4>Типы жилья</h4>
              <ul>
                <li v-for="listingType in city.listingTypes" :key="listingType.listingType">
                  <div class="city-type">
                    <span class="city-type__name">{{ listingType.listingType }}</span>
                    <span class="city-type__profit">
                      {{ formatMetricValue('revenue', listingType.metrics.revenue) }}
                    </span>
                  </div>
                  <p>
                    {{ listingType.metrics.submits }} заявок,
                    {{ listingType.metrics.bookings }} броней,
                    {{ listingType.metrics.whatsup }} WhatsApp
                  </p>
                </li>
              </ul>
            </div>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>
    </section>

    <v-alert
      v-if="!loading && cities.length === 0"
      type="info"
      variant="tonal"
      class="mt-6 rounded-3xl border border-slate-200"
    >
      Нет данных для отображения за выбранный период
    </v-alert>
  </div>
</template>

<style scoped>
  .city-list :deep(.v-expansion-panel) {
    background: transparent;
    border-radius: 0;
  }

  .city-list :deep(.v-expansion-panel::after) {
    border-color: rgba(15, 23, 42, 0.12);
  }

  .city-list :deep(.v-expansion-panel-title) {
    min-height: 52px;
    padding: 12px 0;
    letter-spacing: 0;
    touch-action: manipulation;
  }

  .city-list :deep(.v-expansion-panel-title:hover) {
    background: rgba(15, 23, 42, 0.03);
  }

  .city-list :deep(.v-expansion-panel-title:focus-visible) {
    outline: 2px solid #535a92;
    outline-offset: -2px;
  }

  .city-list :deep(.v-expansion-panel-text__wrapper) {
    padding: 0 0 16px;
  }

  .city-head {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 12px;
    align-items: baseline;
    width: 100%;
    padding-right: 8px;
  }

  .city-head__name {
    overflow: hidden;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .city-head__profit {
    font-size: 0.95rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.3;
  }

  .city-metrics {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 16px;
    margin: 4px 0 0;
  }

  .city-metrics div {
    min-width: 0;
  }

  .city-metrics dt {
    margin: 0;
    color: #64748b;
    font-size: 0.75rem;
    font-weight: 400;
    line-height: 1.3;
  }

  .city-metrics dd {
    margin: 2px 0 0;
    overflow-wrap: anywhere;
    font-size: 0.95rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.3;
  }

  .city-types {
    margin-top: 16px;
  }

  .city-types h4 {
    margin: 0;
    font-size: 0.95rem;
    font-weight: 600;
    line-height: 1.3;
  }

  .city-types ul {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
  }

  .city-types li {
    padding: 10px 0;
    border-top: 1px solid rgba(15, 23, 42, 0.12);
  }

  .city-type {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 8px 12px;
    align-items: baseline;
  }

  .city-type__name {
    min-width: 0;
    font-size: 0.92rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .city-type__profit {
    font-size: 0.92rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    line-height: 1.35;
  }

  .city-types p {
    margin: 2px 0 0;
    color: #64748b;
    font-size: 0.75rem;
    line-height: 1.4;
  }

  @media (min-width: 720px) {
    .city-metrics {
      grid-template-columns: repeat(4, minmax(0, 1fr));
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .city-list :deep(.v-expansion-panel-title) {
      transition: none;
    }
  }
</style>
