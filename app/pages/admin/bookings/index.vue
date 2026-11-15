<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import BookingListPage from '~/modules/Admin/Booking/components/BookingListPage.vue';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });
</script>

<template>
  <BookingListPage />
</template>
