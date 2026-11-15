<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import BookingCrudPage from '~/modules/Admin/BookingCRUD/components/BookingCrudPage.vue';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });

  const route = useRoute();
  const bookingId = computed(() => Number.parseInt(String(route.params.id ?? ''), 10));
</script>

<template>
  <BookingCrudPage mode="edit" :booking-id="bookingId" />
</template>
