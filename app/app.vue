<template>
	<NuxtLoadingIndicator color="#AAC7FF"/>
	<NuxtLayout>
		<NuxtPage/>
		<AuthModal/>
		<LandLordInfoModal/>
	</NuxtLayout>
</template>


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

<script setup lang="ts">
import 'v-calendar/style.css';
import AuthModal from "~/modules/Auth/components/AuthModal.vue";
import BurgerMenuModal from "~/modules/Menu/components/BurgerMenuModal.vue";
import useSearch from "~/modules/Booking/composables/useSearch";
import LandLordInfoModal from "~/modules/Common/LandLordInfoModal.vue";

const {loadSearchData} = useSearch()
	
await loadSearchData();
	
</script>