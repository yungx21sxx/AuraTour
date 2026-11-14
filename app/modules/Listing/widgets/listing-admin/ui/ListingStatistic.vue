<template>
  <section class="listing-statistic mt-8">
    <div class="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h3 class="text-2xl font-bold text-slate-900">Статистика объекта</h3>
        <p class="mt-1 text-sm text-slate-500">
          Динамика по просмотрам, заявкам, броням, избранному, WhatsApp и прибыли
        </p>
      </div>

      <button
        type="button"
        class="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm transition hover:border-slate-300 hover:shadow-md lg:w-auto lg:min-w-[320px]"
        @click="datePickerModal = true"
      >
        <v-icon :icon="mdiCalendarMonthOutline" class="text-slate-500"></v-icon>
        <div>
          <div class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Период</div>
          <div class="mt-1 text-sm font-medium text-slate-900">
            {{ formattedDateRange }}
          </div>
        </div>
      </button>

      <DateRangePickModal v-model:range="dateRangeModel" v-model:is-open="datePickerModal" />
    </div>

    <div v-if="isLoading" class="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
      <v-skeleton-loader
        v-for="index in 6"
        :key="index"
        class="rounded-3xl border border-slate-200"
        type="card"
      />
    </div>

    <v-alert
      v-else-if="error"
      type="error"
      variant="tonal"
      rounded="xl"
      class="mb-4"
      :text="error"
    />

    <div v-else-if="!emptyData" class="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-3">
      <div v-for="item in chartCards" :key="item.key">
        <v-card
          :class="[
            'rounded-3xl border shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg',
            item.cardClass,
          ]"
          elevation="0"
        >
          <v-card-text class="p-6">
            <div class="mb-4 flex items-center justify-between gap-3">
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
                height="320"
                line-width="1"
                marker-size="9"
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
                      {{ item.labels[index] }}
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

    <v-alert
      v-else
      type="info"
      variant="tonal"
      rounded="xl"
      class="mb-4"
      text="Нет данных за выбранный период"
    />
  </section>
</template>

<script setup lang="ts">
  import {
    mdiArrowDown,
    mdiArrowUp,
    mdiCalendarCheck,
    mdiCalendarMonthOutline,
    mdiCurrencyRub,
    mdiEyeOutline,
    mdiFileDocumentOutline,
    mdiHeartOutline,
    mdiWhatsapp,
  } from '@mdi/js';
  import { computed, onMounted, ref, watch } from 'vue';
  import DateRangePickModal from '~/common/ui/base/DateRangePickModal.vue';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import { apiFetch } from '~/common/api/client';

  interface StatisticItem {
    date: string;
    views: number;
    favorites: number;
    bookings: number;
    submits: number;
    revenue: number;
    whatsup: number;
  }

  interface StatisticResponse {
    statistics: StatisticItem[];
  }

  interface ListingDateRange {
    start: Date | null;
    end: Date | null;
  }

  interface ChartCardItem {
    key: 'views' | 'favorites' | 'bookings' | 'submits' | 'whatsup' | 'revenue';
    title: string;
    value: string;
    icon: string;
    color: string;
    gradient: [string, string];
    cardClass: string;
    iconClass: string;
    series: number[];
    labels: string[];
    peakLabel: string;
    trends: Array<'up' | 'down'>;
    chartWidth: number;
  }

  const datePickerModal = ref(false);
  const dateRange = ref<ListingDateRange>({
    start: null,
    end: null,
  });
  const statistics = ref<StatisticItem[]>([]);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  const currencyFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
  });
  const numberFormatter = new Intl.NumberFormat('ru-RU');

  const formattedDateRange = computed(() => {
    if (!dateRange.value.start || !dateRange.value.end) {
      return 'Весь доступный период';
    }

    return `${formatDate(dateRange.value.start)} - ${formatDate(dateRange.value.end)}`;
  });

  const dateRangeModel = computed({
    get: () => dateRange.value as unknown as { start: Date; end: Date },
    set: (value: { start: Date; end: Date }) => {
      dateRange.value = value as unknown as ListingDateRange;
    },
  });

  const emptyData = computed(() => statistics.value.length === 0);

  function formatDate(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatDateLabel(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const monthNames = [
      'Янв',
      'Фев',
      'Мар',
      'Апр',
      'Май',
      'Июн',
      'Июл',
      'Авг',
      'Сен',
      'Окт',
      'Ноя',
      'Дек',
    ];
    const month = monthNames[date.getMonth()];
    return `${day} ${month}`;
  }

  function formatMetricValue(key: ChartCardItem['key'], value: number) {
    return key === 'revenue' ? currencyFormatter.format(value) : numberFormatter.format(value);
  }

  function getTrendValues(points: StatisticItem[], key: ChartCardItem['key']) {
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

  const chartCards = computed<ChartCardItem[]>(() => {
    const metricsMap: Array<{
      key: ChartCardItem['key'];
      title: string;
      icon: string;
      color: string;
      gradient: [string, string];
      cardClass: string;
      iconClass: string;
    }> = [
      {
        key: 'views',
        title: 'Просмотры',
        icon: mdiEyeOutline,
        color: '#6366f1',
        gradient: ['#6366f188', '#6366f112'],
        cardClass: 'border-indigo-200 bg-indigo-50/80',
        iconClass: 'bg-indigo-100 text-indigo-700',
      },
      {
        key: 'favorites',
        title: 'В избранном',
        icon: mdiHeartOutline,
        color: '#ec4899',
        gradient: ['#ec489988', '#ec489912'],
        cardClass: 'border-pink-200 bg-pink-50/80',
        iconClass: 'bg-pink-100 text-pink-700',
      },
      {
        key: 'bookings',
        title: 'Бронирования',
        icon: mdiCalendarCheck,
        color: '#10b981',
        gradient: ['#10b98188', '#10b98112'],
        cardClass: 'border-emerald-200 bg-emerald-50/80',
        iconClass: 'bg-emerald-100 text-emerald-700',
      },
      {
        key: 'submits',
        title: 'Заявки',
        icon: mdiFileDocumentOutline,
        color: '#f59e0b',
        gradient: ['#f59e0b88', '#f59e0b12'],
        cardClass: 'border-amber-200 bg-amber-50/80',
        iconClass: 'bg-amber-100 text-amber-700',
      },
      {
        key: 'whatsup',
        title: 'Мессендджеры или звонки',
        icon: mdiWhatsapp,
        color: '#0ea5e9',
        gradient: ['#0ea5e988', '#0ea5e912'],
        cardClass: 'border-sky-200 bg-sky-50/80',
        iconClass: 'bg-sky-100 text-sky-700',
      },
      {
        key: 'revenue',
        title: 'Прибыль',
        icon: mdiCurrencyRub,
        color: '#8b5cf6',
        gradient: ['#8b5cf688', '#8b5cf612'],
        cardClass: 'border-violet-200 bg-violet-50/80',
        iconClass: 'bg-violet-100 text-violet-700',
      },
    ];

    return metricsMap.map((item) => {
      const points = statistics.value;
      const series = points.length > 0 ? points.map((point) => point[item.key] || 0) : [0];
      const labels =
        points.length > 0
          ? points.map((point) => formatDateLabel(new Date(point.date)))
          : ['Нет данных'];
      const total = points.reduce((sum, point) => sum + (point[item.key] || 0), 0);
      const peakPoint = [...points].sort((a, b) => (b[item.key] || 0) - (a[item.key] || 0))[0];
      const trends =
        points.length > 0 ? getTrendValues(points, item.key) : (['up'] as Array<'up' | 'down'>);

      return {
        ...item,
        value: formatMetricValue(item.key, total),
        series,
        labels,
        trends,
        peakLabel: peakPoint
          ? `${formatDateLabel(new Date(peakPoint.date))}: ${formatMetricValue(item.key, peakPoint[item.key] || 0)}`
          : 'Нет данных',
        chartWidth: Math.max(420, series.length * 64 * 2),
      };
    });
  });

  const { mainListingData } = useListing();

  async function fetchData(): Promise<void> {
    isLoading.value = true;
    error.value = null;

    try {
      const queryParams: Record<string, string> = {};

      if (dateRange.value.start && dateRange.value.end) {
        queryParams.startDate = formatDate(dateRange.value.start);
        queryParams.endDate = formatDate(dateRange.value.end);
      }

      if (!mainListingData.value) {
        return;
      }

      const response = await apiFetch<StatisticResponse>(
        `/api/statistics/${mainListingData.value.id}`,
        {
          query: queryParams,
        },
      );

      statistics.value = response.statistics || [];
    } catch (err) {
      console.error('Ошибка при получении данных:', err);
      error.value = 'Не удалось загрузить данные.';
      statistics.value = [];
    } finally {
      isLoading.value = false;
    }
  }

  onMounted(() => {
    fetchData();
  });

  watch(
    () => dateRange.value,
    () => {
      if (dateRange.value.start && dateRange.value.end) {
        fetchData();
      }
    },
    { deep: true },
  );
</script>
