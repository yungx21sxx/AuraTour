<script setup lang="ts">
  import { SCOPES } from '~/common/auth/scopes';
  import StatisticsPage from '~/modules/Admin/Statistics/components/StatisticsPage.vue';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN],
  });
</script>

<template>
  <StatisticsPage />
</template>
