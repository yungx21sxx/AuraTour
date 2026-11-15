<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import AdminPageHeader from '~/common/admin/AdminPageHeader.vue';
  import ListingForm from '~/modules/Admin/ListingCRUD/components/ListingForm.vue';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });
</script>

<template>
  <div class="flex flex-col gap-6">
    <AdminPageHeader />
    <client-only>
      <ListingForm mode="create" :show-heading="false" />
    </client-only>
  </div>
</template>
