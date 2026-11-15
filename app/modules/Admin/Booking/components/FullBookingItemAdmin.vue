<script setup lang="ts">
  import BookingAdminCard from '~/modules/Admin/Booking/components/BookingAdminCard.vue';
  import BookingDetailsAdmin from '~/modules/Admin/Booking/components/BookingDetailsAdmin.vue';
  import type { BookingItemWithListingAdminResponse } from '~/modules/Admin/Booking/types/response.types';

  const { booking } = defineProps<{
    booking: BookingItemWithListingAdminResponse;
  }>();

  const emit = defineEmits<{
    (e: 'onUpdate'): void;
  }>();

  const detailsOpen = ref(false);
</script>

<template>
  <BookingAdminCard :booking="booking" @open="detailsOpen = true" />
  <BookingDetailsAdmin
    v-model:is-open="detailsOpen"
    :booking="booking"
    @on-update="emit('onUpdate')"
  />
</template>
