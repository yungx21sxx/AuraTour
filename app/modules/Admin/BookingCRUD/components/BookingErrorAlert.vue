<script setup lang="ts">
  const props = defineProps<{
    message: string;
    type?: 'error' | 'warning';
  }>();

  const lines = computed(() =>
    props.message
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
  );
</script>

<template>
  <UAlert v-if="lines.length" :color="type ?? 'error'" variant="subtle">
    <template #description>
      <ul v-if="lines.length > 1" class="m-0 list-disc space-y-1 pl-5">
        <li v-for="(line, index) in lines" :key="index">{{ line }}</li>
      </ul>
      <span v-else>{{ lines[0] }}</span>
    </template>
  </UAlert>
</template>
