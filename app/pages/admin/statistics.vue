<script setup lang="ts">
  import StatisticsPage from '~/modules/Admin/Statistics/components/StatisticsPage.vue';

  definePageMeta({
    layout: 'admin',
    middleware: ['admin-only'],
  });
</script>

<template>
  <StatisticsPage />
</template>
