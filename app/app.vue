<template>
  <UApp>
    <NuxtLoadingIndicator color="#AAC7FF" />
    <NuxtLayout>
      <NuxtPage />
      <AuthModal />
    </NuxtLayout>
    <UINotificationSnackbar />
  </UApp>
</template>

<script setup lang="ts">
  import AuthModal from '~/modules/Auth/components/AuthModal.vue';
  import UINotificationSnackbar from './common/notifications/UINotificationSnackbar.vue';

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
