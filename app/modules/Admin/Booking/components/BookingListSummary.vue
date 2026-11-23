<script setup lang="ts">
  import type { BookingAdminListSummary } from '#shared/types/response/booking.response';
  import { computed } from 'vue';
  import { formatBookingCount, formatBookingMoney } from '~/modules/Admin/Booking/lib/bookingList';

  const props = defineProps<{
    summary: BookingAdminListSummary | null;
    labels?: Partial<{
      bookings: string;
      totalPrice: string;
      prepay: string;
      nights: string;
    }>;
  }>();

  const items = computed(() => {
    if (!props.summary) return [];

    return [
      {
        label: props.labels?.bookings ?? 'Брони',
        value: formatBookingCount(props.summary.bookings),
      },
      {
        label: props.labels?.totalPrice ?? 'Сумма',
        value: formatBookingMoney(props.summary.totalPrice),
      },
      {
        label: props.labels?.prepay ?? 'Предоплата',
        value: formatBookingMoney(props.summary.prepay),
      },
      {
        label: props.labels?.nights ?? 'Ночи',
        value: formatBookingCount(props.summary.nights),
      },
    ];
  });
</script>

<template>
  <div v-if="summary" class="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
    <div
      v-for="item in items"
      :key="item.label"
      class="rounded-lg border border-solid border-md3-surfaceContainerHighest bg-white px-3.5 py-3"
    >
      <div class="text-xl font-semibold leading-tight text-md3-primary">{{ item.value }}</div>
      <div class="mt-1 text-sm text-md3-onSurface">{{ item.label }}</div>
    </div>
  </div>
  <p v-else class="mb-0 mt-4 text-sm text-md3-onSurface">Считаем сводку…</p>
</template>
