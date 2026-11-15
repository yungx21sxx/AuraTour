<script setup lang="ts">
  import type { BookingAdminListSummary } from '#shared/types/response/booking.response';
  import { computed } from 'vue';
  import { formatBookingCount, formatBookingMoney } from '~/modules/Admin/Booking/lib/bookingList';

  const { summary } = defineProps<{
    summary: BookingAdminListSummary | null;
  }>();

  const items = computed(() => {
    if (!summary) return [];

    return [
      { label: 'Брони', value: formatBookingCount(summary.bookings) },
      { label: 'Сумма', value: formatBookingMoney(summary.totalPrice) },
      { label: 'Предоплата', value: formatBookingMoney(summary.prepay) },
      { label: 'Ночи', value: formatBookingCount(summary.nights) },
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
