<script setup lang="ts">
  import { SCOPES } from '~/common/auth/scopes';
  import ListingUpdateForm from '~/modules/Admin/ListingCRUD/components/ListingUpdateForm.vue';

  definePageMeta({
    layout: 'lk',
    requiredScopes: [SCOPES.AUTH],
  });
</script>

<template>
  <client-only>
    <ListingUpdateForm />
  </client-only>
</template>

<style scoped lang="scss"></style>
