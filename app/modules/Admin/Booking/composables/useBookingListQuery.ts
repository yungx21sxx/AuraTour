import type { ComputedRef, Ref } from 'vue'
import type {
  BookingAdminListResponse,
  BookingSortField,
  BookingSortOrder
} from '#shared/types/response/booking.response'
import type {
  BookingListFilters,
  BookingListTableOptions,
  BookingListView
} from '~/modules/Admin/Booking/model/bookingList.types'
import { computed, ref, watch } from 'vue'
import { apiFetch, readApiErrorMessage } from '~/common/api/client'
import { buildBookingListParams } from '~/modules/Admin/Booking/lib/bookingList'
import { BOOKING_CARD_PAGE_SIZE } from '~/modules/Admin/Booking/model/bookingList.constants'

type InfiniteScrollDoneStatus = 'ok' | 'empty' | 'loading' | 'error'

interface InfiniteScrollLoadEvent {
  done: (status: InfiniteScrollDoneStatus) => void
}

const TABLE_SORT_FIELDS = new Set<BookingSortField>(['createdAt', 'checkIn', 'checkOut'])

export default function useBookingListQuery(source: {
  view: Ref<BookingListView>
  filters: ComputedRef<BookingListFilters>
  filterKey: ComputedRef<readonly (string | number)[]>
  sortBy: Ref<BookingSortField>
  sortOrder: Ref<BookingSortOrder>
}) {
  const queryCache = useQueryCache()
  const tablePage = ref(1)
  const tablePageSize = ref(10)

  watch(source.filterKey, () => {
    tablePage.value = 1
  })

  function params(page: number, pageSize: number) {
    return buildBookingListParams(source.filters.value, page, pageSize)
  }

  const bookingsQuery = useInfiniteQuery<BookingAdminListResponse, Error, number>({
    key: () => [
      'admin',
      'booking-list',
      'cards',
      ...source.filterKey.value
    ],
    initialPageParam: 1,
    query: ({ pageParam }) =>
      apiFetch<BookingAdminListResponse>('/api/bookings/all', {
        params: params(pageParam, BOOKING_CARD_PAGE_SIZE)
      }),
    getNextPageParam: lastPage =>
      lastPage.page * lastPage.pageSize < lastPage.totalCount
        ? lastPage.page + 1
        : null,
    enabled: () => source.view.value === 'cards',
    staleTime: 1000 * 30
  })

  const tableQuery = useQuery<BookingAdminListResponse>({
    key: () => [
      'admin',
      'booking-list',
      'table',
      tablePage.value,
      tablePageSize.value,
      ...source.filterKey.value
    ],
    query: () =>
      apiFetch<BookingAdminListResponse>('/api/bookings/all', {
        params: params(tablePage.value, tablePageSize.value)
      }),
    enabled: () => source.view.value === 'table',
    staleTime: 1000 * 30
  })

  const bookings = computed(
    () => bookingsQuery.data.value?.pages.flatMap(page => page.bookings) ?? []
  )
  const tableBookings = computed(() => tableQuery.data.value?.bookings ?? [])
  const tableTotal = computed(() => tableQuery.data.value?.totalCount ?? 0)
  const isTableLoading = computed(() => tableQuery.isPending.value)
  const isCardsLoading = computed(
    () => bookingsQuery.isPending.value && bookings.value.length === 0
  )

  const bookingsErrorMessage = computed(() => {
    const error
      = source.view.value === 'cards'
        ? bookingsQuery.error.value
        : tableQuery.error.value
    if (!error)
      return ''
    return readApiErrorMessage(error, '') || 'Не удалось загрузить бронирования'
  })

  const isCardsEmpty = computed(
    () => !isCardsLoading.value && !bookingsErrorMessage.value && bookings.value.length === 0
  )

  const summary = computed(() => {
    if (source.view.value === 'cards')
      return bookingsQuery.data.value?.pages[0]?.summary ?? null
    return tableQuery.data.value?.summary ?? null
  })

  async function onLoadMore({ done }: InfiniteScrollLoadEvent) {
    if (bookingsQuery.isLoading.value || bookingsQuery.isPending.value) {
      done('ok')
      return
    }

    if (!bookingsQuery.hasNextPage.value) {
      done('empty')
      return
    }

    try {
      await bookingsQuery.loadNextPage()
      done(bookingsQuery.hasNextPage.value ? 'ok' : 'empty')
    } catch {
      done('error')
    }
  }

  function onTableOptions(options: BookingListTableOptions) {
    const sort = options.sortBy?.[0]
    const sortField = sort?.key
    if (sortField && TABLE_SORT_FIELDS.has(sortField as BookingSortField)) {
      source.sortBy.value = sortField as BookingSortField
      source.sortOrder.value = sort?.order === 'asc'
        ? 'asc'
        : 'desc'
    }
    tablePage.value = options.page
    tablePageSize.value = options.itemsPerPage
  }

  async function refreshBookings() {
    await queryCache.invalidateQueries({
      key: ['admin', 'booking-list']
    }, 'all')
  }

  return {
    tablePage,
    tablePageSize,
    bookings,
    tableBookings,
    tableTotal,
    isCardsLoading,
    isTableLoading,
    isCardsEmpty,
    bookingsErrorMessage,
    summary,
    onLoadMore,
    onTableOptions,
    refreshBookings
  }
}
