<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import LkPageHeader from '~/common/lk/LkPageHeader.vue';
  import ListingForm from '~/modules/Admin/ListingCRUD/components/ListingForm.vue';

  definePageMeta({
    layout: 'lk',
    requiredScopes: [SCOPES.AUTH],
  });
</script>

<template>
  <div class="flex flex-col gap-6">
    <LkPageHeader />
    <client-only>
      <ListingForm mode="create" :show-heading="false" />
    </client-only>
  </div>
</template>
