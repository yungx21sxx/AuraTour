<template>
  <div
    v-if="value"
    class="list-element grid grid-cols-1 md:grid-cols-2 gap-2 items-center py-4 border-0 border-solid border-b border-neutral-300"
  >
    <span class="text-sm text-secondary-500">{{ label }}</span>
    <span class="text-base text-secondary-900 font-medium">{{ value }}</span>
  </div>
</template>

<script setup lang="ts">
  defineProps<{ label: string; value: string | undefined }>();
</script>

<style scoped></style>
