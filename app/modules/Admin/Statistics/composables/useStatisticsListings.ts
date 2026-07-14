import { ref } from 'vue';
import type {
  StatisticsDateRangeRequest,
  StatisticsListingsItem,
  StatisticsListingsResponse,
  StatisticsTableHeader,
  StatisticsTableOptions,
  StatisticsTableSortItem,
} from '~/modules/Admin/Statistics/types/statistics.types';

const defaultTableOptions: StatisticsTableOptions = {
  page: 1,
  itemsPerPage: 20,
  sortBy: [],
};

export default function useStatisticsListings() {
  const itemsPerPage = ref(defaultTableOptions.itemsPerPage);
  const serverItems = ref<StatisticsListingsItem[]>([]);
  const totalItems = ref(0);
  const loading = ref(false);
  const tableOptions = ref<StatisticsTableOptions>({ ...defaultTableOptions });

  const headers = ref<StatisticsTableHeader[]>([
    { title: '', key: 'open', align: 'start', sortable: false },
    { title: 'id', align: 'start', sortable: true, key: 'id' },
    { title: 'Название', sortable: false, key: 'title', align: 'end' },
    { title: 'Просмотры', key: 'views', align: 'end' },
    { title: 'Коммуникации', key: 'whatsup', align: 'end' },
    { title: 'Заявки', key: 'submits', align: 'end' },
    { title: 'Брони', key: 'bookings', align: 'end' },
    { title: 'Прибыль', key: 'revenue', align: 'end' },
    { title: 'В избранных', key: 'favorites', align: 'end' },
  ]);

  function getSortingPayload(sortBy: StatisticsTableSortItem[]) {
    const firstSort = sortBy[0];

    if (!firstSort) {
      return {
        sortBy: 'revenue',
        sortOrder: 'desc' as const,
      };
    }

    return {
      sortBy: firstSort.key,
      sortOrder: firstSort.order === 'asc' ? 'asc' : 'desc',
    };
  }

  async function fetchListings(
    options: StatisticsTableOptions,
    dateRangeBody: StatisticsDateRangeRequest = {},
  ) {
    loading.value = true;
    itemsPerPage.value = options.itemsPerPage;
    tableOptions.value = {
      page: options.page,
      itemsPerPage: options.itemsPerPage,
      sortBy: options.sortBy ?? [],
    };

    try {
      const sortingPayload = getSortingPayload(tableOptions.value.sortBy);
      const response = await $fetch<StatisticsListingsResponse>('/api/statistics/listings', {
        method: 'POST',
        body: {
          page: tableOptions.value.page,
          itemsPerPage: tableOptions.value.itemsPerPage,
          ...sortingPayload,
          ...dateRangeBody,
        },
      });

      serverItems.value = response.data;
      totalItems.value = response.pagination.totalItems;
    } catch (error) {
      console.error('Ошибка при загрузке статистики по объектам:', error);
      serverItems.value = [];
      totalItems.value = 0;
    } finally {
      loading.value = false;
    }
  }

  async function loadItems(
    options: StatisticsTableOptions,
    dateRangeBody: StatisticsDateRangeRequest = {},
  ) {
    await fetchListings(options, dateRangeBody);
  }

  async function reload(dateRangeBody: StatisticsDateRangeRequest = {}) {
    await fetchListings(
      {
        ...tableOptions.value,
        page: 1,
        itemsPerPage: itemsPerPage.value,
      },
      dateRangeBody,
    );
  }

  async function openListing(id: number | string) {
    if (!id) {
      return;
    }

    const link = typeof id === 'string' ? `/hotel/${id}` : `/listing/${id}`;

    await navigateTo(link, {
      open: {
        target: '_blank',
      },
    });
  }

  return {
    headers,
    itemsPerPage,
    loadItems,
    loading,
    openListing,
    reload,
    serverItems,
    tableOptions,
    totalItems,
  };
}
