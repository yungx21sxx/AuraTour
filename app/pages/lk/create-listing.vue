<script setup lang="ts">
  import { SCOPES } from '~/common/auth/scopes';
  import ListingCreateForm from '~/modules/Admin/ListingCRUD/components/ListingCreateForm.vue';

  definePageMeta({
    layout: 'lk',
    requiredScopes: [SCOPES.AUTH],
  });
</script>

<template>
  <client-only>
    <ListingCreateForm />
  </client-only>
</template>

<style scoped lang="scss"></style>
