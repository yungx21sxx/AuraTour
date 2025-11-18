<script setup>
  import { useRouter } from 'vue-router';
  import { ref, onMounted } from 'vue';
  import { mdiArrowLeft } from '@mdi/js';

  const router = useRouter();
  const canGoBack = ref(false);

  onMounted(() => {
    // Простая проверка: если history.length > 1, значит был предыдущий маршрут
    canGoBack.value = window.history.length > 1;
  });

  const goBack = () => {
    if (canGoBack.value) {
      window.history.back();
    }
  };
</script>

<template>
  <v-btn
    :disabled="!canGoBack"
    variant="outlined"
    height="35px"
    :prepend-icon="mdiArrowLeft"
    @click="goBack"
  >
    Назад
  </v-btn>
</template>
