<template>
    <div class="list-element grid grid-cols-1 md:grid-cols-2 gap-2 items-center py-4 border-b border-b-black border" v-if="value">
      <span class="text-sm text-gray-500">{{ label }}</span>
      <span class="text-base text-gray-900 font-medium">{{ value }}</span>
    </div>
  </template>

<script setup lang="ts">
    defineProps<{ label: string; value: string | undefined }>();
</script>

<style scoped>
    .list-element {
        border-bottom: 1px solid #e5e7eb;
    }
</style>