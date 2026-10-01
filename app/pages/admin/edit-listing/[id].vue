<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import ListingForm from '~/modules/Admin/ListingCRUD/components/ListingForm.vue';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });
</script>

<template>
  <client-only>
    <ListingForm mode="update" />
  </client-only>
</template>
