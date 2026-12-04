import type { MaybeRefOrGetter } from 'vue'
import type {
  StatisticsDateRangeRequest,
  StatisticsListingsItem,
  StatisticsListingsResponse,
  StatisticsTableHeader,
  StatisticsTableOptions,
  StatisticsTableSortItem
} from '~/modules/Admin/Statistics/types/statistics.types'
import { useQuery } from '@pinia/colada'
import { computed, ref, toValue } from 'vue'
import { apiFetch } from '~/common/api/client'

const defaultTableOptions: StatisticsTableOptions = {
  page: 1,
  itemsPerPage: 20,
  sortBy: []
}

export default function useStatisticsListings(
  dateRangeBody: MaybeRefOrGetter<StatisticsDateRangeRequest>
) {
  const itemsPerPage = ref(defaultTableOptions.itemsPerPage)
  const tableOptions = ref<StatisticsTableOptions>({ ...defaultTableOptions })

  const headers = ref<StatisticsTableHeader[]>([
    {
      title: '',
      key: 'open',
      align: 'start',
      sortable: false
    },
    {
      title: 'id',
      align: 'start',
      sortable: true,
      key: 'id'
    },
    {
      title: 'Название',
      sortable: false,
      key: 'title',
      align: 'end'
    },
    { title: 'Просмотры', key: 'views', align: 'end' },
    { title: 'Коммуникации', key: 'whatsup', align: 'end' },
    { title: 'Заявки', key: 'submits', align: 'end' },
    { title: 'Брони', key: 'bookings', align: 'end' },
    { title: 'Прибыль', key: 'revenue', align: 'end' },
    { title: 'В избранных', key: 'favorites', align: 'end' }
  ])

  function getSortingPayload(sortBy: StatisticsTableSortItem[]) {
    const firstSort = sortBy[0]

    if (!firstSort) {
      return {
        sortBy: 'revenue',
        sortOrder: 'desc' as const
      }
    }

    return {
      sortBy: firstSort.key,
      sortOrder: firstSort.order === 'asc'
        ? 'asc'
        : 'desc'
    }
  }

  const listingsQuery = useQuery({
    key: () => {
      const requestDateRange = toValue(dateRangeBody)
      const firstSort = tableOptions.value.sortBy[0]

      return [
        'statistics',
        'listings',
        requestDateRange.startDate ?? null,
        requestDateRange.endDate ?? null,
        tableOptions.value.page,
        tableOptions.value.itemsPerPage,
        firstSort?.key ?? 'revenue',
        firstSort?.order === 'asc'
          ? 'asc'
          : 'desc'
      ]
    },
    query: async () => {
      const requestDateRange = toValue(dateRangeBody)
      const sortingPayload = getSortingPayload(tableOptions.value.sortBy)

      return await apiFetch<StatisticsListingsResponse>('/api/statistics/listings', {
        method: 'POST',
        body: {
          page: tableOptions.value.page,
          itemsPerPage: tableOptions.value.itemsPerPage,
          ...sortingPayload,
          ...requestDateRange
        }
      })
    }
  })

  function loadItems(options: StatisticsTableOptions) {
    itemsPerPage.value = options.itemsPerPage
    tableOptions.value = {
      page: options.page,
      itemsPerPage: options.itemsPerPage,
      sortBy: options.sortBy ?? []
    }
  }

  function setItemsPerPage(value: number) {
    itemsPerPage.value = value
    tableOptions.value = {
      ...tableOptions.value,
      itemsPerPage: value,
      page: 1
    }
  }

  async function openListing(id: number | string) {
    if (!id) {
      return
    }

    const link = typeof id === 'string'
      ? `/hotel/${id}`
      : `/listing/${id}`

    await navigateTo(link, {
      open: {
        target: '_blank'
      }
    })
  }

  return {
    headers,
    itemsPerPage,
    loadItems,
    loading: listingsQuery.isPending,
    openListing,
    refreshListingsStatistics: listingsQuery.refetch,
    serverItems: computed<StatisticsListingsItem[]>(() => listingsQuery.data.value?.data ?? []),
    setItemsPerPage,
    tableOptions,
    totalItems: computed(() => listingsQuery.data.value?.pagination.totalItems ?? 0)
  }
}
