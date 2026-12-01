<script setup lang="ts">
  defineProps<{
    loading?: boolean;
    block?: boolean;
    type?: 'button' | 'submit' | 'reset';
  }>();
</script>

<template>
  <UButton color="primary" variant="solid" :loading="loading" :block="block" :type="type ?? 'button'">
    <slot />
  </UButton>
</template>