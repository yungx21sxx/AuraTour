<template>
  <NuxtLoadingIndicator color="#AAC7FF" />
  <v-app theme="light">
    <NuxtLayout>
      <NuxtPage />
      <AuthModal />
    </NuxtLayout>
  </v-app>
</template>

<script setup lang="ts">
  import AuthModal from '~/modules/Auth/components/AuthModal.vue';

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
