<script setup>
import { ref, onMounted } from 'vue';
    
  const canGoBack = ref(false);

  onMounted(() => {
    canGoBack.value = window.history.length > 1;
  });

  const goBack = () => {
    if (canGoBack.value) {
      window.history.back();
    }
  };
</script>

<template>
  <UButton variant="outline" class="h-[35px]" :disabled="!canGoBack" @click="goBack">
    <template #leading>
      <UIcon name="i-lucide-arrow-left" class="size-5" />
    </template>
    Назад
  </UButton>
</template>