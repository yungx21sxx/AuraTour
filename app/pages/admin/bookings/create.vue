<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import BookingCrudPage from '~/modules/Admin/BookingCRUD/components/BookingCrudPage.vue';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });
</script>

<template>
  <BookingCrudPage mode="create" />
</template>
