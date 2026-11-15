<script setup lang="ts">
  import type { BookingAdminListItemResponse } from '#shared/types/response/booking.response';
  import FullBookingItemAdmin from '~/modules/Admin/Booking/components/FullBookingItemAdmin.vue';

  defineProps<{
    bookings: BookingAdminListItemResponse[];
    loading: boolean;
    empty: boolean;
  }>();

  const emit = defineEmits<{
    load: [event: { done: (status: 'ok' | 'empty' | 'loading' | 'error') => void }];
    update: [];
  }>();
</script>

<template>
  <div v-if="loading" class="flex justify-center py-12">
    <v-progress-circular indeterminate color="primary" />
  </div>
  <v-alert
    v-else-if="empty"
    type="info"
    variant="tonal"
    text="По текущим фильтрам бронирования не найдены"
  />
  <v-infinite-scroll
    v-else
    mode="intersect"
    margin="200"
    color="primary"
    @load="emit('load', $event)"
  >
    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
      <FullBookingItemAdmin
        v-for="booking in bookings"
        :key="booking.id"
        :booking="booking"
        @on-update="emit('update')"
      />
    </div>
  </v-infinite-scroll>
</template>
