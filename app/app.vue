<template>
  <NuxtLoadingIndicator color="#AAC7FF" />
  <v-app theme="light">
    <NuxtLayout>
      <NuxtPage />
      <AuthModal />
      <LandLordInfoModal />
    </NuxtLayout>
  </v-app>
</template>

<script setup lang="ts">
  import AuthModal from '~/modules/Auth/components/AuthModal.vue';
  import LandLordInfoModal from '~/modules/Common/LandLordInfoModal.vue';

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
