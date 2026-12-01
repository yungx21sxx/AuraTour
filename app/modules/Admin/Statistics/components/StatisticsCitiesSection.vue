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

  const cityAccordionItems = computed(() =>
    props.cities.map((city) => ({
      label: city.cityName,
      value: city.cityName,
      city,
    })),
  );
</script>

<template>
  <div class="mt-8">
    <div v-if="loading" class="mb-4 flex justify-center py-8">
      <div
        class="size-8 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700"
      />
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

        <UBadge color="primary" variant="soft" size="sm">
          {{ props.cities.length }} городов в выборке
        </UBadge>
      </div>

      <UAccordion
        type="multiple"
        :items="cityAccordionItems"
        :ui="{
          item: 'rounded-none border-x-0 border-t-0 border-b border-slate-900/10 bg-transparent',
          trigger:
            'min-h-[52px] w-full touch-manipulation justify-between gap-2 px-0 py-3 hover:bg-slate-900/[0.03] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#535a92] focus-visible:-outline-offset-2 motion-reduce:transition-none',
          label: 'min-w-0 flex-1 text-left font-normal normal-case tracking-normal',
          content: 'p-0',
          body: 'px-0 pb-4 pt-0',
        }"
      >
        <template #default="{ item }">
          <span class="city-head">
            <span class="city-head__name">{{ item.city.cityName }}</span>
            <span class="city-head__profit">
              {{ formatMetricValue('revenue', item.city.metrics.revenue) }}
            </span>
          </span>
        </template>

        <template #body="{ item }">
          <dl class="city-metrics">
            <div
              v-for="metricCard in cityMetricCards"
              :key="`${item.city.cityName}-${metricCard.key}`"
            >
              <dt>{{ metricCard.title }}</dt>
              <dd>{{ formatMetricValue(metricCard.key, item.city.metrics[metricCard.key]) }}</dd>
            </div>
          </dl>

          <div v-if="item.city.listingTypes.length > 0" class="city-types">
            <h4>Типы жилья</h4>
            <ul>
              <li v-for="listingType in item.city.listingTypes" :key="listingType.listingType">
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
        </template>
      </UAccordion>
    </section>

    <UAlert
      v-if="!loading && cities.length === 0"
      color="info"
      variant="subtle"
      class="mt-6 rounded-3xl border border-slate-200"
      description="Нет данных для отображения за выбранный период"
    />
  </div>
</template>

<style scoped>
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
</style>
