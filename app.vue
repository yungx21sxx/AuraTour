<template>
	<NuxtLoadingIndicator color="#7059FF"/>
	<NuxtLayout>
		<NuxtPage/>
		<AuthModal/>
		<BurgerMenuModal/>
		<LandLordInfoModal/>
	</NuxtLayout>
</template>


<style lang="scss">

</style>
<script setup lang="ts">
import 'v-calendar/style.css';
import AuthModal from "~/modules/Auth/components/AuthModal.vue";
import BurgerMenuModal from "~/modules/Menu/components/BurgerMenuModal.vue";
import useSearch from "~/modules/Booking/composables/useSearch";
import LandLordInfoModal from "~/modules/Common/LandLordInfoModal.vue";

const {loadSearchData} = useSearch()
	
await loadSearchData();

// onBeforeMount(() => {
// 	const head = document.querySelector('head');
// 	if (!head) return;
//
// 	const observer = new MutationObserver((mutationsList) => {
// 		for (const mutation of mutationsList) {
// 			// mutation.type может быть 'childList', 'attributes', 'characterData'
// 			console.log('Изменения в <head>:', mutation);
// 		}
// 	});
//
// 	observer.observe(head, {
// 		childList: true,      // отслеживать добавление/удаление узлов
// 		attributes: true,     // отслеживать изменения атрибутов
// 		subtree: true,        // отслеживать изменения во всех потомках
// 		characterData: true   // отслеживать изменения текста
// 	});
//
// 	// Если нужно отключить:
// 	// observer.disconnect();
// });
	
</script>