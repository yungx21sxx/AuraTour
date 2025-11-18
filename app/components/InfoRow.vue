<template>
  <div
    v-if="value"
    class="list-element grid grid-cols-1 md:grid-cols-2 gap-2 items-center py-4 border-0 border-solid border-b border-md3-outlineVariant"
  >
    <span class="text-sm text-md3-on-surface-variant">{{ label }}</span>
    <span class="text-base text-md3-on-background font-medium">{{ value }}</span>
  </div>
</template>

<script setup lang="ts">
  import SearchPage from '~/modules/Search/components/SearchPage.vue';

  defineProps<{ label: string; value: string | undefined }>();
</script>

<style scoped></style>
