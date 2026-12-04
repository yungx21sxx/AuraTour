<script setup lang="ts">
import AuthModal from '~/modules/Auth/components/AuthModal.vue'

onMounted(async () => {
  await import('v-calendar/style.css')
})
</script>

<template>
  <UApp>
    <NuxtLoadingIndicator color="#AAC7FF" />
    <NuxtLayout>
      <NuxtPage />
      <AuthModal />
    </NuxtLayout>
  </UApp>
</template>

<style>
  html {
    color-scheme: light;
  }
  body {
    transition: none !important;
  }
</style>
