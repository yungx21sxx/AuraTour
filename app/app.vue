<template>
  <NuxtLoadingIndicator color="#AAC7FF" />
  <v-app :theme="theme">
    <NuxtLayout>
      <NuxtPage />
      <AuthModal />
      <LandLordInfoModal />
    </NuxtLayout>
  </v-app>
</template>

<script setup lang="ts">
  import 'v-calendar/style.css';
  import AuthModal from '~/modules/Auth/components/AuthModal.vue';
  import BurgerMenuModal from '~/modules/Menu/components/BurgerMenuModal.vue';
  import useSearch from '~/modules/Booking/composables/useSearch';
  import LandLordInfoModal from '~/modules/Common/LandLordInfoModal.vue';
  import useAppTheme from '~/modules/Common/useAppTheme';

  const { theme } = useAppTheme();

  const { loadSearchData } = useSearch();

  await loadSearchData();
</script>

<style>
  html.dark {
    color-scheme: dark;
  }
  html.light {
    color-scheme: light;
  }
  body {
    transition: none !important;
  }
</style>
