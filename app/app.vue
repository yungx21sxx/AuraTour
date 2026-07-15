<template>
  <NuxtLoadingIndicator color="#AAC7FF" />
  <v-app theme="light">
    <NuxtLayout>
      <NuxtPage />
      <AuthModal />
    </NuxtLayout>
    <UINotificationSnackbar />
  </v-app>
  <PiniaColadaDevtools />
</template>

<script setup lang="ts">
  import AuthModal from '~/modules/Auth/components/AuthModal.vue';
  import UINotificationSnackbar from './common/notifications/UINotificationSnackbar.vue';
  import { PiniaColadaDevtools } from '@pinia/colada-devtools';

  onMounted(async () => {
    await import('v-calendar/style.css');
  });
</script>

<style>
  html {
    color-scheme: light;
  }
  body {
    transition: none !important;
  }
</style>
