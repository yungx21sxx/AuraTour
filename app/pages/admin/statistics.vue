<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import AdminPageHeader from '~/common/admin/AdminPageHeader.vue';
  import StatisticsPage from '~/modules/Admin/Statistics/components/StatisticsPage.vue';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN],
  });
</script>

<template>
  <div class="flex flex-col gap-6">
    <AdminPageHeader />
    <StatisticsPage />
  </div>
</template>
