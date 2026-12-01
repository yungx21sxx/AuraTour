<script setup lang="ts">
    import { computed, ref, watch } from 'vue';
    import type {
    StatisticsListingsItem,
    StatisticsTableHeader,
    StatisticsTableOptions,
    StatisticsTableSortItem,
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

  const page = ref(1);
  const sortBy = ref<StatisticsTableSortItem[]>([]);

  const currencyFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 2,
  });

  const numberFormatter = new Intl.NumberFormat('ru-RU');
  const icons = {
    chart: 'i-lucide-chart-column',
    currency: 'i-lucide-russian-ruble',
    views: 'i-lucide-eye',
    favorites: 'i-lucide-heart',
    open: 'i-lucide-external-link',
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

  function alignClass(align: StatisticsTableHeader['align']) {
    if (align === 'end') return 'text-right';
    if (align === 'center') return 'text-center';
    return 'text-left';
  }

  function columnOrder(key: string) {
    return sortBy.value.find((item) => item.key === key)?.order;
  }

  function toggleSort(header: StatisticsTableHeader) {
    if (header.sortable === false) return;

    const current = sortBy.value[0];
    if (!current || current.key !== header.key) {
      sortBy.value = [{ key: header.key, order: 'asc' }];
    } else if (current.order === 'asc') {
      sortBy.value = [{ key: header.key, order: 'desc' }];
    } else {
      sortBy.value = [];
    }

    page.value = 1;
  }

  watch(
    [page, sortBy, itemsPerPageModel],
    () => {
      emit('options', {
        page: page.value,
        itemsPerPage: itemsPerPageModel.value,
        sortBy: sortBy.value,
      });
    },
    { deep: true, immediate: true },
  );

  watch([() => props.totalItems, itemsPerPageModel], () => {
    const perPage = itemsPerPageModel.value || 1;
    const pageCount = props.totalItems <= 0 ? 1 : Math.ceil(props.totalItems / perPage);
    if (page.value > pageCount) page.value = pageCount;
  });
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
      <UBadge
        v-if="mostProfitableItem"
        color="secondary"
        variant="soft"
        size="sm"
        class="rounded-lg"
      >
        Лидер по прибыли: {{ mostProfitableItem.title }} -
        {{ formatCurrency(mostProfitableItem.revenue) }}
      </UBadge>
      <UBadge color="primary" variant="soft" size="sm" class="rounded-lg">
        Сортировка и пагинация серверные
      </UBadge>
    </div>

    <div class="overflow-hidden rounded-[28px] border border-neutral-200 bg-white shadow-sm">
      <div class="overflow-x-auto">
        <table class="w-full min-w-[980px] border-collapse text-sm">
          <thead class="bg-neutral-50">
            <tr>
              <th
                v-for="header in headers"
                :key="header.key"
                class="whitespace-nowrap border-b border-neutral-200 bg-neutral-50 px-4 py-3 text-xs font-bold uppercase tracking-wider text-neutral-500"
                :class="alignClass(header.align)"
                :aria-sort="
                  header.sortable === false
                    ? undefined
                    : columnOrder(header.key) === 'asc'
                      ? 'ascending'
                      : columnOrder(header.key) === 'desc'
                        ? 'descending'
                        : 'none'
                "
              >
                <button
                  v-if="header.sortable !== false"
                  type="button"
                  class="inline-flex items-center gap-1 border-0 bg-transparent p-0 font-bold uppercase tracking-wider text-inherit"
                  @click="toggleSort(header)"
                >
                  {{ header.title }}
                  <span v-if="columnOrder(header.key) === 'asc'" aria-hidden="true">↑</span>
                  <span v-else-if="columnOrder(header.key) === 'desc'" aria-hidden="true">↓</span>
                </button>
                <span v-else>{{ header.title }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td :colspan="headers.length" class="px-4 py-10">
                <div class="flex items-center justify-center">
                  <div
                    class="size-8 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700"
                  />
                </div>
              </td>
            </tr>
            <tr v-else-if="!items.length">
              <td :colspan="headers.length" class="px-4 py-10 text-center text-slate-500">
                Нет данных за выбранный период
              </td>
            </tr>
            <template v-else>
              <tr
                v-for="item in items"
                :key="item.id"
                class="transition-colors duration-200 hover:bg-neutral-50"
              >
                <td
                  v-for="header in headers"
                  :key="header.key"
                  class="border-b border-neutral-100 px-4 py-3 align-middle"
                  :class="alignClass(header.align)"
                >
                  <span v-if="header.key === 'id'" class="font-medium text-slate-700">{{
                    item.id
                  }}</span>

                  <div v-else-if="header.key === 'title'" class="min-w-[220px] py-2">
                    <div class="font-semibold text-slate-900">{{ item.title }}</div>
                    <div class="mt-1 text-xs text-slate-500">ID: {{ item.id }}</div>
                  </div>

                  <div
                    v-else-if="header.key === 'views'"
                    class="flex items-center justify-end gap-2"
                  >
                    <UIcon :name="icons.views" class="size-4 text-slate-400" />
                    <span class="font-medium text-slate-700">{{
                      formatNumber(item.views || 0)
                    }}</span>
                  </div>

                  <div
                    v-else-if="header.key === 'favorites'"
                    class="flex items-center justify-end gap-2"
                  >
                    <UIcon :name="icons.favorites" class="size-4 text-rose-400" />
                    <span class="font-medium text-slate-700">{{
                      formatNumber(item.favorites || 0)
                    }}</span>
                  </div>

                  <div v-else-if="header.key === 'submits'" class="flex justify-end">
                    <UBadge color="warning" variant="soft" size="sm" class="rounded-lg">
                      {{ formatNumber(item.submits || 0) }}
                    </UBadge>
                  </div>

                  <div v-else-if="header.key === 'bookings'" class="flex justify-end">
                    <UBadge color="success" variant="soft" size="sm" class="rounded-lg">
                      {{ formatNumber(item.bookings || 0) }}
                    </UBadge>
                  </div>

                  <div v-else-if="header.key === 'whatsup'" class="flex justify-end">
                    <UBadge color="info" variant="soft" size="sm" class="rounded-lg">
                      {{ formatNumber(item.whatsup || 0) }}
                    </UBadge>
                  </div>

                  <div
                    v-else-if="header.key === 'revenue'"
                    class="flex items-center justify-end gap-2"
                  >
                    <UIcon :name="icons.currency" class="size-4 text-violet-500" />
                    <span class="font-semibold text-slate-900">{{
                      formatCurrency(item.revenue || 0)
                    }}</span>
                  </div>

                  <div v-else-if="header.key === 'open'" class="flex justify-end">
                    <UButton
                      color="primary"
                      variant="soft"
                      size="sm"
                      class="rounded-lg"
                      @click="emit('open', item.id)"
                    >
                      <template #leading>
                        <UIcon :name="icons.open" class="size-4" />
                      </template>
                      Открыть
                    </UButton>
                  </div>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>

      <div class="flex justify-end border-t border-neutral-200 bg-white px-4 py-3">
        <UPagination v-model:page="page" :items-per-page="itemsPerPage" :total="totalItems" />
      </div>
    </div>
    <div class="mt-3 flex items-center gap-2 text-sm text-slate-500">
      <UIcon :name="icons.chart" class="size-[18px]" />
      <span>На странице отображается {{ items.length }} из {{ totalItems }} объектов</span>
    </div>
  </section>
</template>
