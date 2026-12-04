<script setup lang="ts">
import type {
  BookingAdminListItemResponse,
  BookingSortField,
  BookingSortOrder
} from '#shared/types/response/booking.response'
import type { BookingListTableOptions } from '~/modules/Admin/Booking/model/bookingList.types'
import { computed } from 'vue'
import {
  bookingChargedPrepay,
  bookingChargedTotal,
  bookingGuestName,
  bookingListStatusColor,
  bookingListStatusText,
  bookingManagerName,
  formatBookingMoney
} from '~/modules/Admin/Booking/lib/bookingList'
import { bookingListTableHeaders } from '~/modules/Admin/Booking/model/bookingList.constants'
import { beautifyDates } from '~/modules/Admin/Booking/utils'

type StatusUiColor
  = | 'primary'
    | 'secondary'
    | 'tertiary'
    | 'neutral'
    | 'error'
    | 'success'
    | 'warning'
    | 'info'

const props = defineProps<{
  bookings: BookingAdminListItemResponse[]
  total: number
  page: number
  pageSize: number
  loading: boolean
  sortBy: BookingSortField
  sortOrder: BookingSortOrder
}>()

const emit = defineEmits<{
  'update:options': [options: BookingListTableOptions]
  'open': [event: Event, row: { item: BookingAdminListItemResponse }]
}>()

const pageSizeItems = [
  { label: '10', value: 10 },
  { label: '20', value: 20 },
  { label: '50', value: 50 }
]

const pageFrom = computed(() =>
  props.total === 0
    ? 0
    : (props.page - 1) * props.pageSize + 1
)
const pageTo = computed(() => Math.min(props.page * props.pageSize, props.total))

const pageModel = computed({
  get: () => props.page,
  set: (page: number) => {
    emit('update:options', {
      page,
      itemsPerPage: props.pageSize,
      sortBy: [
        { key: props.sortBy, order: props.sortOrder }
      ]
    })
  }
})

function uiStatusColor(color: string): StatusUiColor {
  if (color === 'green')
    return 'success'
  if (color === 'red')
    return 'error'
  if (color === 'blue')
    return 'info'
  if (color === 'orange' || color === 'amber')
    return 'warning'
  if (color === 'grey' || color === 'gray')
    return 'neutral'
  if (
    color === 'primary'
    || color === 'secondary'
    || color === 'tertiary'
    || color === 'neutral'
    || color === 'error'
    || color === 'success'
    || color === 'warning'
    || color === 'info'
  ) {
    return color
  }
  return 'neutral'
}

function toggleSort(key: string) {
  const order = props.sortBy === key && props.sortOrder === 'asc'
    ? 'desc'
    : 'asc'
  emit('update:options', {
    page: props.page,
    itemsPerPage: props.pageSize,
    sortBy: [
      { key, order }
    ]
  })
}

function onPageSize(value: unknown) {
  const size = typeof value === 'number'
    ? value
    : Number(value)
  if (!Number.isFinite(size) || size === props.pageSize)
    return
  emit('update:options', {
    page: 1,
    itemsPerPage: size,
    sortBy: [
      { key: props.sortBy, order: props.sortOrder }
    ]
  })
}
</script>

<template>
  <div
    class="bookings-table overflow-hidden rounded-2xl border border-slate-200 bg-white"
    :aria-busy="loading"
  >
    <div v-if="loading && bookings.length" class="h-1 w-full animate-pulse bg-primary-200" />
    <div class="overflow-x-auto">
      <table class="w-full min-w-[1080px] text-sm">
        <thead class="bg-neutral-50">
          <tr>
            <th
              v-for="header in bookingListTableHeaders"
              :key="header.key"
              scope="col"
              class="border-b border-neutral-200 px-3 py-3 text-left text-[11px] font-bold uppercase tracking-wider whitespace-nowrap text-slate-500"
              :class="header.align === 'end' ? 'text-right' : ''"
              :style="header.minWidth ? { minWidth: `${header.minWidth}px` } : undefined"
              :aria-sort="
                header.sortable && sortBy === header.key
                  ? sortOrder === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : undefined
              "
            >
              <button
                v-if="header.sortable"
                type="button"
                class="inline-flex items-center gap-1"
                @click="toggleSort(header.key)"
              >
                {{ header.title }}
                <span v-if="sortBy === header.key">{{ sortOrder === 'asc' ? '↑' : '↓' }}</span>
              </button>
              <template v-else>
                {{ header.title }}
              </template>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading && !bookings.length">
            <td :colspan="bookingListTableHeaders.length" class="px-3 py-6">
              <p class="mb-3 text-sm text-slate-500">
                Загружаем бронирования
              </p>
              <div class="space-y-2">
                <USkeleton v-for="row in 5" :key="row" class="h-8 w-full" />
              </div>
            </td>
          </tr>
          <tr v-else-if="!bookings.length">
            <td
              :colspan="bookingListTableHeaders.length"
              class="px-3 py-8 text-center text-sm text-slate-500"
            >
              По текущим фильтрам бронирования не найдены
            </td>
          </tr>
          <template v-else>
            <tr
              v-for="item in bookings"
              :key="item.id"
              class="cursor-pointer border-t border-neutral-200 hover:bg-neutral-50"
              @click="emit('open', $event, { item })"
            >
              <td
                v-for="header in bookingListTableHeaders"
                :key="header.key"
                class="px-3 py-2 align-middle"
                :class="header.align === 'end' ? 'text-right' : ''"
              >
                <span v-if="header.key === 'id'" class="bookings-table__id">{{ item.id }}</span>
                <span v-else-if="header.key === 'createdAt'" class="bookings-table__date">
                  {{ beautifyDates(item.createdAt) }}
                </span>
                <span
                  v-else-if="header.key === 'checkIn'"
                  class="bookings-table__date bookings-table__date--stay"
                >
                  {{ beautifyDates(item.checkIn) }}
                </span>
                <span
                  v-else-if="header.key === 'checkOut'"
                  class="bookings-table__date bookings-table__date--stay"
                >
                  {{ beautifyDates(item.checkOut) }}
                </span>
                <div v-else-if="header.key === 'listing'" class="bookings-table__stack">
                  <div class="bookings-table__primary">
                    {{ item.listing.title }}
                  </div>
                  <div class="bookings-table__secondary">
                    {{ item.listing.city }}
                  </div>
                </div>
                <div v-else-if="header.key === 'guest'" class="bookings-table__stack">
                  <div class="bookings-table__primary">
                    {{ bookingGuestName(item) || 'Гость не указан' }}
                  </div>
                  <div class="bookings-table__secondary">
                    {{ item.userPhone || 'Телефон не указан' }}
                  </div>
                </div>
                <UBadge
                  v-else-if="header.key === 'status'"
                  :color="uiStatusColor(bookingListStatusColor(item))"
                  variant="soft"
                  size="sm"
                >
                  {{ bookingListStatusText(item) }}
                </UBadge>
                <span v-else-if="header.key === 'total'" class="bookings-table__money">
                  {{ formatBookingMoney(bookingChargedTotal(item)) }}
                </span>
                <span
                  v-else-if="header.key === 'prepay'"
                  class="bookings-table__money bookings-table__money--muted"
                >
                  {{ formatBookingMoney(bookingChargedPrepay(item)) }}
                </span>
                <span
                  v-else-if="header.key === 'manager'"
                  :class="item.managedBy ? 'bookings-table__primary' : 'bookings-table__secondary'"
                >
                  {{ bookingManagerName(item) }}
                </span>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
    <div class="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 px-3 py-2">
      <label class="flex items-center gap-2 text-sm text-slate-500">
        На странице:
        <USelect
          :model-value="pageSize"
          :items="pageSizeItems"
          value-key="value"
          label-key="label"
          size="sm"
          class="w-20"
          @update:model-value="onPageSize"
        />
      </label>
      <p class="m-0 text-sm text-slate-500">
        {{ pageFrom }}–{{ pageTo }} из {{ total }}
      </p>
      <UPagination v-model:page="pageModel" :total="total" :items-per-page="pageSize" />
    </div>
  </div>
</template>

<style scoped lang="scss">
  .bookings-table__id {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
    color: #64748b;
  }

  .bookings-table__date {
    font-variant-numeric: tabular-nums;
    color: #64748b;
    white-space: nowrap;
  }

  .bookings-table__date--stay {
    color: #0f172a;
    font-weight: 600;
  }

  .bookings-table__stack {
    padding: 6px 0;
    min-width: 160px;
  }

  .bookings-table__primary {
    font-weight: 600;
    color: #0f172a;
    line-height: 1.3;
  }

  .bookings-table__secondary {
    margin-top: 2px;
    color: #64748b;
    font-size: 12px;
    line-height: 1.3;
  }

  .bookings-table__money {
    display: block;
    text-align: right;
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    color: #0f172a;
    white-space: nowrap;
  }

  .bookings-table__money--muted {
    font-weight: 600;
    color: #334155;
  }
</style>
