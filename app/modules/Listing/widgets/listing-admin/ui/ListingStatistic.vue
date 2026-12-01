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
        <UIcon name="i-lucide-calendar" class="size-5 text-slate-500" />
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
      <USkeleton class="h-24 w-full rounded-2xl" />
    </div>

    <UAlert v-else-if="error" color="error" variant="subtle" :description="error" />

    <div v-else-if="!emptyData" class="grid grid-cols-1 gap-6 xl:grid-cols-2">
      <div v-for="item in chartCards" :key="item.key">
        <div class="mb-4 flex items-center justify-between gap-3">
          <div>
            <div class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
              {{ item.title }}
            </div>
            <div class="mt-2 text-3xl font-bold text-slate-900">{{ item.value }}</div>
            <div class="mt-1 text-sm text-slate-500">Пиковый период: {{ item.peakLabel }}</div>
          </div>
          <UAvatar :class="['size-12 shrink-0', item.iconClass]">
            <UIcon :name="item.icon" class="size-5" />
          </UAvatar>
        </div>

        <AreaChart
          :data="item.chartData"
          :categories="item.categories"
          :height="220"
          :y-domain="[0, undefined]"
          :hide-legend="true"
          :padding="{ top: 8, right: 56, bottom: 4, left: 8 }"
          :x-explicit-ticks="item.xTicks"
          :x-formatter="
            (tick: number | Date) => item.chartData[Number(tick)]?.axisLabel ?? ''
          "
          :y-formatter="(value: number | Date) => formatMetricValue(item.key, Number(value || 0))"
          :tooltip-title-formatter="(point) => point.label"
        />
      </div>
    </div>

    <UAlert v-else color="info" variant="subtle" description="Нет данных за выбранный период" />
  </section>
</template>

<script setup lang="ts">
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

  function formatDateLabel(value: string): string {
    const [year, month, day] = value.split('-');
    const monthNames = [
      'янв',
      'фев',
      'мар',
      'апр',
      'май',
      'июн',
      'июл',
      'авг',
      'сен',
      'окт',
      'ноя',
      'дек',
    ];
    return `${day} ${monthNames[Number(month) - 1] ?? ''} ${year}`;
  }

  function formatMetricValue(key: ChartCardItem['key'], value: number) {
    return key === 'revenue' ? currencyFormatter.format(value) : numberFormatter.format(value);
  }

  function getXTicks(length: number, maxTicks = 6) {
    const count = Math.min(length, maxTicks);

    return Array.from({ length: count }, (_, index) =>
      count === 1 ? 0 : Math.round((index * (length - 1)) / (count - 1)),
    );
  }

  const chartCards = computed<ChartCardItem[]>(() => {
    const metricsMap: Array<{
      key: ChartCardItem['key'];
      title: string;
      icon: string;
      color: string;
      iconClass: string;
    }> = [
      {
        key: 'views',
        title: 'Просмотры',
        icon: 'i-lucide-eye',
        color: '#6366f1',
        iconClass: 'bg-indigo-100 text-indigo-700',
      },
      {
        key: 'favorites',
        title: 'В избранном',
        icon: 'i-lucide-heart',
        color: '#ec4899',
        iconClass: 'bg-pink-100 text-pink-700',
      },
      {
        key: 'bookings',
        title: 'Бронирования',
        icon: 'i-lucide-calendar-check',
        color: '#10b981',
        iconClass: 'bg-emerald-100 text-emerald-700',
      },
      {
        key: 'submits',
        title: 'Заявки',
        icon: 'i-lucide-file-text',
        color: '#f59e0b',
        iconClass: 'bg-amber-100 text-amber-700',
      },
      {
        key: 'whatsup',
        title: 'Мессендджеры или звонки',
        icon: 'i-lucide-message-circle',
        color: '#0ea5e9',
        iconClass: 'bg-sky-100 text-sky-700',
      },
      {
        key: 'revenue',
        title: 'Прибыль',
        icon: 'i-lucide-russian-ruble',
        color: '#8b5cf6',
        iconClass: 'bg-violet-100 text-violet-700',
      },
    ];

    return metricsMap.map((item) => {
      const points = statistics.value;
      const labels =
        points.length > 0
          ? points.map((point) => formatDateLabel(point.date))
          : ['Нет данных'];
      const total = points.reduce((sum, point) => sum + (point[item.key] || 0), 0);
      const peakPoint = [...points].sort((a, b) => (b[item.key] || 0) - (a[item.key] || 0))[0];

      return {
        ...item,
        value: formatMetricValue(item.key, total),
        chartData: labels.map((label, index) => ({
          label,
          axisLabel: label,
          value: points[index]?.[item.key] || 0,
        })),
        peakLabel: peakPoint
          ? `${formatDateLabel(peakPoint.date)}: ${formatMetricValue(item.key, peakPoint[item.key] || 0)}`
          : 'Нет данных',
        xTicks: getXTicks(labels.length),
        categories: {
          value: {
            name: item.title,
            color: item.color,
          },
        },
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
