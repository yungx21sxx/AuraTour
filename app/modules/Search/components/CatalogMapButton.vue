<script setup lang="ts">
  import { mdiMapOutline } from '@mdi/js';

  const { mobile = false } = defineProps<{
    mobile?: boolean;
  }>();

  const emit = defineEmits<{
    open: [];
  }>();
</script>

<template>
  <div
    class="mb-6 rounded-2xl bg-[url('/map.png')] bg-cover bg-center bg-no-repeat"
    :class="
      mobile
        ? 'hidden max-w-[400px] px-8 py-[45px] max-[500px]:block'
        : 'border border-white/80 p-8 shadow-[0_2px_8px_rgba(0,0,0,0.1)] transition-transform duration-200 hover:-translate-y-0.5 focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary'
    "
  >
    <v-btn :prepend-icon="mdiMapOutline" color="tertiaryContainer" block @click="emit('open')">
      Показать на карте
    </v-btn>
  </div>
</template>
