<script setup lang="ts">
  import type {
    BookingAdminListItemResponse,
    BookingSortField,
    BookingSortOrder,
  } from '#shared/types/response/booking.response';
  import { bookingListTableHeaders } from '~/modules/Admin/Booking/model/bookingList.constants';
  import type { BookingListTableOptions } from '~/modules/Admin/Booking/model/bookingList.types';
  import {
    bookingChargedPrepay,
    bookingChargedTotal,
    bookingGuestName,
    bookingListStatusColor,
    bookingListStatusText,
    bookingManagerName,
    formatBookingMoney,
  } from '~/modules/Admin/Booking/lib/bookingList';
  import { beautifyDates } from '~/modules/Admin/Booking/utils';

  const props = defineProps<{
    bookings: BookingAdminListItemResponse[];
    total: number;
    page: number;
    pageSize: number;
    loading: boolean;
    sortBy: BookingSortField;
    sortOrder: BookingSortOrder;
  }>();

  const emit = defineEmits<{
    'update:options': [options: BookingListTableOptions];
    open: [event: Event, row: { item: BookingAdminListItemResponse }];
  }>();
</script>

<template>
  <div class="bookings-table overflow-hidden rounded-2xl border border-slate-200 bg-white">
    <v-data-table-server
      class="bookings-table__grid"
      density="comfortable"
      hover
      must-sort
      :headers="bookingListTableHeaders"
      :items="bookings"
      :sort-by="[{ key: props.sortBy, order: props.sortOrder }]"
      :items-length="total"
      :items-per-page="pageSize"
      :items-per-page-options="[10, 20, 50]"
      items-per-page-text="На странице:"
      :loading="loading"
      :page="page"
      page-text="{0}–{1} из {2}"
      item-value="id"
      loading-text="Загружаем бронирования"
      no-data-text="По текущим фильтрам бронирования не найдены"
      @update:options="emit('update:options', $event)"
      @click:row="
        (event: Event, row: { item: BookingAdminListItemResponse }) => emit('open', event, row)
      "
    >
      <template #[`item.id`]="{ item }">
        <span class="bookings-table__id">{{ item.id }}</span>
      </template>
      <template #[`item.createdAt`]="{ item }">
        <span class="bookings-table__date">{{ beautifyDates(item.createdAt) }}</span>
      </template>
      <template #[`item.checkIn`]="{ item }">
        <span class="bookings-table__date bookings-table__date--stay">{{
          beautifyDates(item.checkIn)
        }}</span>
      </template>
      <template #[`item.checkOut`]="{ item }">
        <span class="bookings-table__date bookings-table__date--stay">{{
          beautifyDates(item.checkOut)
        }}</span>
      </template>
      <template #[`item.listing`]="{ item }">
        <div class="bookings-table__stack">
          <div class="bookings-table__primary">{{ item.listing.title }}</div>
          <div class="bookings-table__secondary">{{ item.listing.city }}</div>
        </div>
      </template>
      <template #[`item.guest`]="{ item }">
        <div class="bookings-table__stack">
          <div class="bookings-table__primary">
            {{ bookingGuestName(item) || 'Гость не указан' }}
          </div>
          <div class="bookings-table__secondary">{{ item.userPhone || 'Телефон не указан' }}</div>
        </div>
      </template>
      <template #[`item.status`]="{ item }">
        <v-chip :color="bookingListStatusColor(item)" variant="tonal" size="small">
          {{ bookingListStatusText(item) }}
        </v-chip>
      </template>
      <template #[`item.total`]="{ item }">
        <span class="bookings-table__money">{{
          formatBookingMoney(bookingChargedTotal(item))
        }}</span>
      </template>
      <template #[`item.prepay`]="{ item }">
        <span class="bookings-table__money bookings-table__money--muted">
          {{ formatBookingMoney(bookingChargedPrepay(item)) }}
        </span>
      </template>
      <template #[`item.manager`]="{ item }">
        <span :class="item.managedBy ? 'bookings-table__primary' : 'bookings-table__secondary'">
          {{ bookingManagerName(item) }}
        </span>
      </template>
    </v-data-table-server>
  </div>
</template>

<style scoped lang="scss">
  .bookings-table {
    :deep(.bookings-table__grid table) {
      min-width: 1080px;
      border-collapse: separate;
      border-spacing: 0;
    }

    :deep(.bookings-table__grid thead th) {
      background: #f8fafc;
      color: #64748b;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      border-bottom: 1px solid #e2e8f0;
      white-space: nowrap;
    }

    :deep(.bookings-table__grid th + th),
    :deep(.bookings-table__grid td + td) {
      border-left: 1px solid #f1f5f9;
    }

    :deep(.bookings-table__grid tbody td) {
      border-bottom: 1px solid #e2e8f0;
      vertical-align: middle;
      background: #fff;
    }

    :deep(.bookings-table__grid tbody tr) {
      cursor: pointer;
      transition: background-color 0.15s ease;
    }

    :deep(.bookings-table__grid tbody tr:hover td) {
      background: #f8fafc;
    }

    :deep(.bookings-table__grid .v-data-table-footer) {
      border-top: 1px solid #e2e8f0;
      background: #fff;
      padding: 8px 12px;
    }
  }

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
