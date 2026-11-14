<script setup lang="ts">
  import {
    mdiCalendarCheck,
    mdiCity,
    mdiCurrencyRub,
    mdiFileDocumentOutline,
    mdiWhatsapp,
  } from '@mdi/js';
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
    icon: string;
    cardClass: string;
    iconClass: string;
  }> = [
    {
      key: 'submits',
      title: 'Заявки',
      icon: mdiFileDocumentOutline,
      cardClass: 'border-amber-200 bg-amber-50/80',
      iconClass: 'bg-amber-100 text-amber-700',
    },
    {
      key: 'bookings',
      title: 'Брони',
      icon: mdiCalendarCheck,
      cardClass: 'border-emerald-200 bg-emerald-50/80',
      iconClass: 'bg-emerald-100 text-emerald-700',
    },
    {
      key: 'whatsup',
      title: 'Комуникация',
      icon: mdiWhatsapp,
      cardClass: 'border-sky-200 bg-sky-50/80',
      iconClass: 'bg-sky-100 text-sky-700',
    },
    {
      key: 'revenue',
      title: 'Прибыль',
      icon: mdiCurrencyRub,
      cardClass: 'border-violet-200 bg-violet-50/80',
      iconClass: 'bg-violet-100 text-violet-700',
    },
  ];

  function formatMetricValue(key: keyof StatisticsMetrics, value: number) {
    return key === 'revenue' ? currencyFormatter.format(value) : String(value);
  }

  function getTotalActivity(city: StatisticsCity) {
    return city.metrics.submits + city.metrics.bookings + city.metrics.whatsup;
  }

  function getListingTypeActivity(city: StatisticsCity) {
    return city.listingTypes.reduce(
      (total, listingType) =>
        total +
        listingType.metrics.submits +
        listingType.metrics.bookings +
        listingType.metrics.whatsup,
      0,
    );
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

      <v-expansion-panels variant="accordion" multiple>
        <v-expansion-panel
          v-for="city in props.cities"
          :key="city.cityName"
          elevation="0"
          class="overflow-hidden border border-slate-200 shadow-sm"
        >
          <v-expansion-panel-title class="px-3 py-3 sm:px-5 sm:py-5">
            <div class="flex w-full flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div class="flex min-w-0 items-center gap-4">
                <div
                  class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700"
                >
                  <v-icon :icon="mdiCity"></v-icon>
                </div>

                <div class="min-w-0">
                  <div class="truncate text-base font-bold text-slate-900 sm:text-lg">
                    {{ city.cityName }}
                  </div>
                  <div class="mt-1 text-xs text-slate-500 sm:text-sm">
                    {{ city.listingTypes.length }} типов жилья,
                    {{ getListingTypeActivity(city) }} активностей
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap gap-2">
                <v-chip size="small" variant="tonal" color="warning">
                  {{ city.metrics.submits }} заявок
                </v-chip>
                <v-chip size="small" variant="tonal" color="success">
                  {{ city.metrics.bookings }} броней
                </v-chip>
                <v-chip size="small" variant="tonal" color="info">
                  {{ city.metrics.whatsup }} WhatsApp
                </v-chip>
                <v-chip size="small" variant="tonal" color="secondary">
                  {{ formatMetricValue('revenue', city.metrics.revenue) }}
                </v-chip>
              </div>
            </div>
          </v-expansion-panel-title>

          <v-expansion-panel-text class="border-t border-slate-100 bg-slate-50/60">
            <div class="space-y-8 px-2 py-2 md:px-4 md:py-4">
              <section>
                <div class="mb-4 flex items-center justify-between">
                  <h4 class="text-base font-semibold text-slate-900">Общие показатели</h4>
                  <span class="text-sm text-slate-500">
                    Всего {{ getTotalActivity(city) }} взаимодействий
                  </span>
                </div>

                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div
                    v-for="metricCard in cityMetricCards"
                    :key="`${city.cityName}-${metricCard.key}`"
                    :class="[
                      'rounded-3xl border p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md',
                      metricCard.cardClass,
                    ]"
                  >
                    <div class="flex items-start justify-between gap-3">
                      <div>
                        <div
                          class="text-[11px] font-semibold uppercase tracking-normal text-slate-500 sm:text-xs sm:tracking-[0.18em]"
                        >
                          {{ metricCard.title }}
                        </div>
                        <div class="mt-2 text-xl font-bold text-slate-900 sm:mt-3 sm:text-2xl">
                          {{ formatMetricValue(metricCard.key, city.metrics[metricCard.key]) }}
                        </div>
                      </div>

                      <div
                        :class="[
                          'flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl',
                          metricCard.iconClass,
                        ]"
                      >
                        <v-icon :icon="metricCard.icon"></v-icon>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section v-if="city.listingTypes.length > 0">
                <div class="mb-4 flex items-center justify-between">
                  <h4 class="text-base font-semibold text-slate-900">По типам жилья</h4>
                  <span class="text-sm text-slate-500">
                    {{ city.listingTypes.length }} категорий
                  </span>
                </div>

                <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
                  <v-card
                    v-for="listingType in city.listingTypes"
                    :key="listingType.listingType"
                    class="rounded-3xl border border-slate-200 bg-white/95 shadow-sm"
                    elevation="0"
                  >
                    <v-card-text class="p-5">
                      <div
                        class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"
                      >
                        <div>
                          <div class="text-sm font-semibold text-slate-900 sm:text-base">
                            {{ listingType.listingType }}
                          </div>
                          <div class="mt-1 text-xs text-slate-500 sm:text-sm">
                            {{
                              listingType.metrics.submits +
                              listingType.metrics.bookings +
                              listingType.metrics.whatsup
                            }}
                            активностей
                          </div>
                        </div>

                        <v-chip size="small" color="primary" variant="tonal">
                          {{ formatMetricValue('revenue', listingType.metrics.revenue) }}
                        </v-chip>
                      </div>

                      <div class="mt-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
                        <div class="rounded-2xl bg-amber-50 px-3 py-3">
                          <div class="text-xs font-medium uppercase tracking-wide text-amber-700">
                            Заявки
                          </div>
                          <div
                            class="mt-1 text-base font-semibold text-slate-900 sm:mt-2 sm:text-lg"
                          >
                            {{ listingType.metrics.submits }}
                          </div>
                        </div>

                        <div class="rounded-2xl bg-emerald-50 px-3 py-3">
                          <div class="text-xs font-medium uppercase tracking-wide text-emerald-700">
                            Брони
                          </div>
                          <div
                            class="mt-1 text-base font-semibold text-slate-900 sm:mt-2 sm:text-lg"
                          >
                            {{ listingType.metrics.bookings }}
                          </div>
                        </div>

                        <div class="rounded-2xl bg-sky-50 px-3 py-3">
                          <div class="text-xs font-medium uppercase tracking-wide text-sky-700">
                            Коммуникации
                          </div>
                          <div
                            class="mt-1 text-base font-semibold text-slate-900 sm:mt-2 sm:text-lg"
                          >
                            {{ listingType.metrics.whatsup }}
                          </div>
                        </div>

                        <div class="rounded-2xl bg-violet-50 px-3 py-3">
                          <div class="text-xs font-medium uppercase tracking-wide text-violet-700">
                            Прибыль
                          </div>
                          <div
                            class="mt-1 break-words text-base font-semibold text-slate-900 sm:mt-2 sm:text-lg"
                          >
                            {{ formatMetricValue('revenue', listingType.metrics.revenue) }}
                          </div>
                        </div>
                      </div>
                    </v-card-text>
                  </v-card>
                </div>
              </section>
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
