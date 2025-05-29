<script setup>
	import ListingsSlider from "~/modules/Listing/components/shared/ListingsSlider.vue";
	import BtnPrimary from "~/modules/Common/UI/BtnPrimary.vue";
   import BtnSecondary from "~/modules/Common/UI/BtnSecondary.vue";
   import useSearch from "~/modules/Booking/composables/useSearch.js";

   const housingTypes = ref(null);
   const loaded = ref(false);

   const {searchData} = useSearch();



   onMounted(async () => {
      housingTypes.value = await $fetch('/api/listings/all-types', {
         transform: housingTypes => housingTypes.filter(type => type.totalCount > 0)
      });
      loaded.value = true;
   })


   async function goToCategory(typeId) {
		await navigateTo({
			path: '/search',
			query: {
				housingTypesId: [typeId]
			},
		}, {external: true})
	}
</script>

<template>
	<div class="types mt-8">
		<div class="types__catalog">
			<!-- Отображаем каждый тип жилья как отдельную секцию -->
			<div v-for="housingType of searchData.listingTypes" :key="housingType.id" class="types__section">
				<!-- Заголовок типа жилья -->
				<h2 class="types__heading">{{ housingType.name }}</h2>

				<!-- Слайдер с объектами данного типа -->
				<div itemscope itemtype="https://schema.org/CollectionPage" class="types__list">
					<ListingsSlider
                   :all-types-with-listings="housingTypes"
                   :key="housingType.id"
                   :type-id="housingType.id"
                   :is-loaded="loaded"
               >
						<template #action>
							<v-btn color="primary" variant="outlined" @click="goToCategory(housingType.id)" class="types__btn">
								Смотреть {{numberToVariantsString(housingType.listingsCount)}}
							</v-btn>
						</template>
					</ListingsSlider>
				</div>
			</div>
		</div>
	</div>
</template>

<style scoped lang="scss">
	.types {
		&__title {
			font-size: 32px;
			margin-top: 42px;
			text-align: center;
		}

		&__section {
			margin-bottom: 42px; // Отступ между секциями
		}
		
		&__heading {
			font-size: 24px;
			margin-bottom: 16px;
			font-weight: 600;
		}

		
		@media screen and (max-width: 650px) {
			&__title {
				font-size: 24px;
			}
			
			&__heading {
				font-size: 20px;
			}
			
			&__btn {
				width: 100% !important;
			}
			
			&__section {
				margin-bottom: 38px;
			}
		}
	}
</style>