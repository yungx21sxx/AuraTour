<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import ListingForm from '~/modules/Admin/ListingCRUD/components/ListingForm.vue';

  definePageMeta({
    layout: 'lk',
    requiredScopes: [SCOPES.AUTH],
  });
</script>

<template>
  <client-only>
    <ListingForm mode="create" />
  </client-only>
</template>
