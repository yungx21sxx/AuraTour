<script setup>
import ListingsSlider from "~/modules/Listing/components/shared/ListingsSlider.vue";
import BtnPrimary from "~/modules/Common/UI/BtnPrimary.vue";
import BtnSecondary from "~/modules/Common/UI/BtnSecondary.vue";
import useSearch from "~/modules/Booking/composables/useSearch.js";
import ListingModal from "~/modules/Listing/components/ListingPage/ListingModal.vue";

const housingTypes = ref(null);
const loaded = ref(false);

// Состояние для модального окна
const isModalOpen = ref(false);
const currentListing = ref({
   id: null,
   source: null,
   cid: null
});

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
   } )
}

// Обработчик открытия модального окна
function handleOpenModal(listingData) {
   currentListing.value = {
      id: listingData.id,
      source: listingData.source,
      cid: listingData.cid
   };
   isModalOpen.value = true;
}

// Обработчик закрытия модального окна
function handleCloseModal() {
   isModalOpen.value = false;
   // Очищаем данные текущего объекта после закрытия модального окна
   setTimeout(() => {
      currentListing.value = {
         id: null,
         source: null,
         cid: null
      };
   }, 300); // Небольшая задержка для завершения анимации закрытия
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
							<v-btn color="primary" variant="outlined" :to="`/search/type/${housingType.slug}`" class="types__btn btn-outlined">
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
			font-size: 28px;
			margin-bottom: 24px;
			font-weight: 500;
		}

		
		@media screen and (max-width: 650px) {
			&__title {
				font-size: 24px;
			}

			&__heading {
				font-size: 24px;
        margin-bottom: 20px;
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