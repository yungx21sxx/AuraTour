<script setup lang="ts">
  import {
    mdiChartBoxOutline,
    mdiCurrencyRub,
    mdiEyeOutline,
    mdiHeartOutline,
    mdiOpenInNew,
  } from '@mdi/js';
  import { computed } from 'vue';
  import { VDataTableServer } from 'vuetify/components';
  import type {
    StatisticsListingsItem,
    StatisticsTableHeader,
    StatisticsTableOptions,
  } from '~/modules/Admin/Statistics/types/statistics.types';

  const props = defineProps<{
    headers: StatisticsTableHeader[];
    items: StatisticsListingsItem[];
    itemsPerPage: number;
    loading: boolean;
    totalItems: number;
  }>();

  const emit = defineEmits<{
    'update:itemsPerPage': [value: number];
    options: [value: StatisticsTableOptions];
    open: [value: number | string];
  }>();

  const itemsPerPageModel = computed({
    get: () => props.itemsPerPage,
    set: (value: number) => emit('update:itemsPerPage', value),
  });

  const currencyFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
  });

  const numberFormatter = new Intl.NumberFormat('ru-RU');
  const icons = {
    chart: mdiChartBoxOutline,
    currency: mdiCurrencyRub,
    views: mdiEyeOutline,
    favorites: mdiHeartOutline,
    open: mdiOpenInNew,
  };

  const pageRevenue = computed(() =>
    props.items.reduce((total, item) => total + (item.revenue || 0), 0),
  );
  const mostProfitableItem = computed(
    () => [...props.items].sort((a, b) => b.revenue - a.revenue)[0],
  );

  function formatCurrency(value: number) {
    return currencyFormatter.format(value);
  }

  function formatNumber(value: number) {
    return numberFormatter.format(value);
  }
</script>

<template>
  <section class="statistics-listings mt-10">
    <div class="mb-5 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <h2 class="text-lg font-bold text-slate-900 sm:text-2xl">Статистика по объектам</h2>
        <p class="mt-1 text-xs text-slate-500 sm:text-sm">
          Таблица по просмотрам, заявкам, броням и доходности каждого объекта
        </p>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div class="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div
            class="text-[11px] font-semibold uppercase tracking-normal text-slate-500 sm:text-xs sm:tracking-[0.18em]"
          >
            Объектов
          </div>
          <div class="mt-1 text-lg font-bold text-slate-900 sm:mt-2 sm:text-xl">
            {{ formatNumber(totalItems) }}
          </div>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div
            class="text-[11px] font-semibold uppercase tracking-normal text-slate-500 sm:text-xs sm:tracking-[0.18em]"
          >
            Прибыль на странице
          </div>
          <div class="mt-1 break-words text-lg font-bold text-slate-900 sm:mt-2 sm:text-xl">
            {{ formatCurrency(pageRevenue) }}
          </div>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div
            class="text-[11px] font-semibold uppercase tracking-normal text-slate-500 sm:text-xs sm:tracking-[0.18em]"
          >
            На странице
          </div>
          <div class="mt-1 text-lg font-bold text-slate-900 sm:mt-2 sm:text-xl">
            {{ formatNumber(items.length) }}
          </div>
        </div>
      </div>
    </div>

    <div class="mb-4 flex flex-wrap gap-2">
      <v-chip v-if="mostProfitableItem" color="secondary" variant="tonal" rounded="lg">
        Лидер по прибыли: {{ mostProfitableItem.title }} -
        {{ formatCurrency(mostProfitableItem.revenue) }}
      </v-chip>
      <v-chip color="primary" variant="tonal" rounded="lg">
        Сортировка и пагинация серверные
      </v-chip>
    </div>

    <div class="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
      <v-data-table-server
        v-model:items-per-page="itemsPerPageModel"
        class="statistics-table"
        density="comfortable"
        :headers="headers"
        :items="items"
        :items-length="totalItems"
        :items-per-page-options="[20]"
        :loading="loading"
        item-value="id"
        loading-text="Загружаем статистику по объектам..."
        no-data-text="Нет данных за выбранный период"
        @update:options="emit('options', $event)"
      >
        <template #item.id="{ value }">
          <span class="font-medium text-slate-700">{{ value }}</span>
        </template>

        <template #item.title="{ item }">
          <div class="min-w-[220px] py-2">
            <div class="font-semibold text-slate-900">{{ item.title }}</div>
            <div class="mt-1 text-xs text-slate-500">ID: {{ item.id }}</div>
          </div>
        </template>

        <template #item.views="{ value }">
          <div class="flex items-center justify-end gap-2">
            <v-icon :icon="icons.views" size="16" class="text-slate-400"></v-icon>
            <span class="font-medium text-slate-700">{{ formatNumber(Number(value || 0)) }}</span>
          </div>
        </template>

        <template #item.favorites="{ value }">
          <div class="flex items-center justify-end gap-2">
            <v-icon :icon="icons.favorites" size="16" class="text-rose-400"></v-icon>
            <span class="font-medium text-slate-700">{{ formatNumber(Number(value || 0)) }}</span>
          </div>
        </template>

        <template #item.submits="{ value }">
          <div class="flex justify-end">
            <v-chip color="warning" variant="tonal" size="small" rounded="lg">
              {{ formatNumber(Number(value || 0)) }}
            </v-chip>
          </div>
        </template>

        <template #item.bookings="{ value }">
          <div class="flex justify-end">
            <v-chip color="success" variant="tonal" size="small" rounded="lg">
              {{ formatNumber(Number(value || 0)) }}
            </v-chip>
          </div>
        </template>

        <template #item.whatsup="{ value }">
          <div class="flex justify-end">
            <v-chip color="info" variant="tonal" size="small" rounded="lg">
              {{ formatNumber(Number(value || 0)) }}
            </v-chip>
          </div>
        </template>

        <template #item.revenue="{ value }">
          <div class="flex items-center justify-end gap-2">
            <v-icon :icon="icons.currency" size="16" class="text-violet-500"></v-icon>
            <span class="font-semibold text-slate-900">{{
              formatCurrency(Number(value || 0))
            }}</span>
          </div>
        </template>

        <template #item.open="{ item }">
          <div class="flex justify-end">
            <v-btn
              color="primary"
              variant="tonal"
              rounded="lg"
              size="small"
              :prepend-icon="icons.open"
              @click="emit('open', item.id)"
            >
              Открыть
            </v-btn>
          </div>
        </template>

        <template #loading>
          <div class="flex items-center justify-center py-10">
            <v-progress-circular indeterminate color="primary"></v-progress-circular>
          </div>
        </template>
      </v-data-table-server>
    </div>
    <div class="mt-3 flex items-center gap-2 text-sm text-slate-500">
      <v-icon :icon="icons.chart" size="18"></v-icon>
      <span>На странице отображается {{ items.length }} из {{ totalItems }} объектов</span>
    </div>
  </section>
</template>

<style scoped lang="scss">
  .statistics-listings {
    :deep(.statistics-table .v-table__wrapper) {
      background: rgba(248, 250, 252, 0.5);
    }

    :deep(.statistics-table table) {
      min-width: 980px;
    }

    :deep(.statistics-table thead th) {
      background: #f8fafc;
      color: #64748b;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      border-bottom: 1px solid #e2e8f0;
      white-space: nowrap;
    }

    :deep(.statistics-table tbody tr) {
      transition: background-color 0.2s ease;
    }

    :deep(.statistics-table tbody tr:hover) {
      background: #f8fafc;
    }

    :deep(.statistics-table tbody td) {
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
    }

    :deep(.statistics-table .v-data-table-footer) {
      border-top: 1px solid #e2e8f0;
      background: #fff;
      padding: 12px 16px;
    }

    :deep(.statistics-table .v-data-table-footer__items-per-page) {
      opacity: 0.8;
    }
  }
</style>
