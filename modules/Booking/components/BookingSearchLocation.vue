<script setup lang="ts">
	import useBooking from "~/modules/Booking/composables/useBooking";
	import useSearch from "~/modules/Booking/composables/useSearch";
	import useShowListingCount from "~/composables/useShowListingCount";
	import {mdiMagnify, mdiArrowLeftCircleOutline, mdiShare, mdiArrowRightCircleOutline, mdiChevronLeft, mdiHomeOutline, mdiCityVariantOutline, mdiBed} from "@mdi/js"
	import type {ICitySearchItem} from "~/modules/Booking/types/response.types";
	import type {IMultiSearchResponse, IHotelSearchItem, IListingTypeSearchItem} from "~/types/search.types";
	import { useDebounce } from "~/modules/Search/composables/useDebounce";
	const searchQuery = ref<string>('');
	const {searchData, setChosenCity} = useSearch();
	const isLoading = ref(false);
	const multiSearchResults = ref<IMultiSearchResponse | null>(null);
	
	// Функция для выполнения поиска с debounce
	const debouncedSearch = useDebounce(async () => {
		if (!searchQuery.value.trim()) {
			multiSearchResults.value = null;
			return;
		}
		
		try {
			isLoading.value = true;
			const response = await $fetch<IMultiSearchResponse>(`/api/search/multi?query=${encodeURIComponent(searchQuery.value)}`);
			multiSearchResults.value = response;
		} catch (error) {
			console.error('Ошибка при поиске:', error);
		} finally {
			isLoading.value = false;
		}
	}, 300);
	
	// Отслеживаем изменения в поисковом запросе
	watch(searchQuery, () => {
		debouncedSearch();
	});
	
	// Вычисляемое свойство для проверки наличия результатов поиска
	const hasSearchResults = computed(() => {
		if (!multiSearchResults.value) return false;
		
		const { cities, listingTypes, hotels } = multiSearchResults.value;
		return cities.length > 0 || listingTypes.length > 0 || hotels.length > 0;
	});
	
	const {bookingModals} = useBooking();
	
	
	const showListingCount = useShowListingCount()
	

	
	function closeModal() {
		bookingModals.value.location.isOpen = false;
	}
	
	function onCitySelect(city: ICitySearchItem) {
		bookingModals.value.location.slug = city.slug;
		setChosenCity(city)
		closeModal();
	}
	
	function onListingTypeSelect(type: IListingTypeSearchItem) {
		navigateToUrl(`/search/?housingTypesId=${type.id}`);
		closeModal();
	}
	
	function onHotelSelect(hotel: IHotelSearchItem) {
		navigateToUrl(`/listing/${hotel.id}`);
		closeModal();
	}
	
	function navigateToUrl(url: string) {
		navigateToPage(url);
	}
	
	function navigateToPage(url: string) {
		const router = useRouter();
		router.push(url);
	}
	
	
	const {isMobileOrTablet} = useDevice();
	
	const slide = ref(1)
	
	
</script>

<template>
	<v-dialog v-model="bookingModals.location.isOpen" :fullscreen="isMobileOrTablet" width="600px">
		<v-card :class="['modal', {
			'modal_desktop': !isMobileOrTablet
		}]">
			<v-card-item>
				<div class="modal__header">
					<v-btn color="#7059FF" :icon="mdiArrowLeftCircleOutline" @click="closeModal" variant="tonal"/>
					<h3>Выберите направление</h3>
				</div>
				<div class="modal__search">
					<v-text-field
						v-model="searchQuery"
						placeholder="Введите название города"
						:prepend-inner-icon="mdiMagnify"
						variant="outlined"
					></v-text-field>
					
					<div class="modal__search-res">
						<div v-if="isLoading" class="modal__loading">
							<v-progress-circular indeterminate color="#7059FF"></v-progress-circular>
						</div>
						
						<div v-else-if="searchQuery.length > 0 && multiSearchResults">
							<div v-if="hasSearchResults">
								<!-- Результаты поиска городов -->
								<div v-if="multiSearchResults.cities.length > 0" class="search-section">
									<h4 class="search-section__title">
										Города
									</h4>
								
									<v-card
										v-for="city in multiSearchResults.cities"
										:key="`city-${city.id}`"
										elevation="0"
										@click="onCitySelect(city)"
										class="search-card"
									>
										<div class="search-res">
											<v-icon :icon="mdiCityVariantOutline" color="#7059FF"></v-icon>
											<div class="search-res__block">
												<p class="search-res__city">{{ city.cityName }}, <span>{{ city.regionName }}</span></p>
												<v-chip class="search-res__count" color="#7059FF" variant="tonal" v-if="showListingCount">
													<v-icon start :icon="mdiHomeOutline"></v-icon>
													{{city.listingsCount}}
												</v-chip>
											</div>
										</div>
									</v-card>
								</div>
								
								<!-- Результаты поиска типов жилья -->
								<div v-if="multiSearchResults.listingTypes.length > 0" class="search-section">
									<h4 class="search-section__title">
										Типы жилья
									</h4>
									<v-card
										v-for="type in multiSearchResults.listingTypes"
										:key="`type-${type.id}`"
										elevation="0"
										@click="onListingTypeSelect(type)"
										class="search-card"
									>
										<div class="search-res">
											<v-icon :icon="mdiHomeOutline" color="#7059FF"></v-icon>
											<div class="search-res__block">
												<p class="search-res__city">{{ type.name }}</p>
												<v-chip class="search-res__count" color="#7059FF" variant="tonal" v-if="showListingCount">
													<v-icon start :icon="mdiHomeOutline"></v-icon>
													{{type.listingsCount}}
												</v-chip>
											</div>
										</div>
									</v-card>
								</div>
								
								<!-- Результаты поиска отелей -->
								<div v-if="multiSearchResults.hotels.length > 0" class="search-section">
									<h4 class="search-section__title">
										Отели
									</h4>
									<v-card
										v-for="hotel in multiSearchResults.hotels"
										:key="`hotel-${hotel.id}`"
										elevation="0"
										@click="onHotelSelect(hotel)"
										class="search-card"
									>
										<div class="search-res">
											<v-icon :icon="mdiBed" color="#7059FF"></v-icon>
											<div class="search-res__block">
												<p class="search-res__city">{{ hotel.name }}</p>
												<v-chip class="search-res__count" color="#7059FF" variant="tonal">
													от {{ hotel.minPrice }} ₽
												</v-chip>
											</div>
										</div>
									</v-card>
								</div>
							</div>
							<div v-else class="no-results">
								<p>Ничего не найдено по запросу "{{ searchQuery }}"</p>
							</div>
						</div>
						
						<v-list dense v-else>
							<v-window v-model="slide">
								<v-window-item :value="1">
									<h4>Популярные направления</h4>
									<v-card
										v-for="city in searchData.cities.slice(0,6)"
										:key="city.id"
										elevation="0"
										@click="onCitySelect(city)"
									>
										<div class="search-res">
											<v-icon :icon="mdiMagnify" color="#6a6d81"></v-icon>
											<p>
												{{ city.cityName }}, <span>{{ city.regionName }}</span>
											</p>
											<p class="ml-auto" v-if="showListingCount">{{city.listingsCount}}</p>
										</div>
									</v-card>
									<v-chip class="mt-2 mb-2" color="#7059FF" :append-icon="mdiArrowRightCircleOutline" @click="slide = 2">Все направления</v-chip>
									<h4 class="mt-4">Типы жилья</h4>
									<div style="display: flex; flex-wrap: wrap; gap: 12px;">
										<v-chip
											v-for="type in searchData.listingTypes"
											:key="type.id"
											elevation="0"
											:href="`/search/?housingTypesId=${type.id}`"
											variant="outlined"
											color="#333D46"
										>
											{{ type.name }}
										</v-chip>
									</div>
								</v-window-item>
								<v-window-item :value="2">
									<v-chip class="mt-2 mb-2" color="#7059FF" :prepend-icon="mdiChevronLeft" @click="slide = 1">Популярные направления</v-chip>
									<v-card
										v-for="city in searchData.cities"
										:key="city.id"
										elevation="0"
										@click="onCitySelect(city)"
									>
										<div class="search-res">
											<v-icon :icon="mdiMagnify" color="#6a6d81"></v-icon>
											<p>
												{{ city.cityName }}, <span>{{ city.regionName }}</span>
											</p>
											<p class="ml-auto" v-if="showListingCount">{{city.listingsCount}}</p>
										</div>
									</v-card>
								</v-window-item>
							</v-window>
						
						</v-list>
						
					</div>
				</div>
			</v-card-item>
			
		
		</v-card>
	</v-dialog>

</template>

<style scoped lang="scss">
	.modal__loading {
		display: flex;
		justify-content: center;
		align-items: center;
		height: 300px;
	}
	
	h4 {
		margin-bottom: 16px;
		color: #6a6d81;
	}
	.modal__header {
		display: flex;
		align-items: center;
		gap: 32px;
		margin-bottom: 32px;
	}
	
	.search-section {
		margin-bottom: 24px;
		
		&__title {
			display: flex;
			align-items: center;
	
		
			font-weight: 600;
		}
	}
	
	.search-card {
		transition: all 0.2s ease;
		border-radius: 8px;
	
		&:hover {
			background-color: rgba(112, 89, 255, 0.05);
			cursor: pointer;
		}
	}
	
	.search-res {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 12px;
		margin: 4px 0;
		border-radius: 8px;
		
		&__count {
			margin-left: auto;
			font-size: 12px;
		}
		
		&__block {
			width: 100%;
			display: flex;
			gap: 4px;
			align-items: center;
		}
		
		&__city {
			font-weight: 500;
			font-size: 14px;
		}
		
		span {
			color: #6a6d81;
			font-weight: normal;
		}
	}
	
	.no-results {
		display: flex;
		justify-content: center;
		align-items: center;
		height: 100px;
		color: #6a6d81;
		font-style: italic;
	}
	
	.checkbox {
		&__label {
			display: flex;
			align-items: center;
			gap: 8px;
			max-width: 500px;
			width: 100%;
			
			justify-content: space-between;
			p {
				opacity: 1 !important;
				color: #111016FF !important;
			}
		}
	}
	
	.modal_desktop {
		.modal__search-res {
			height: 500px;
			overflow-y: auto;
			scrollbar-width: thin;
		
			
			&::-webkit-scrollbar {
				width: 6px;
			}
			
			&::-webkit-scrollbar-track {
			
				border-radius: 10px;
			}
			
			&::-webkit-scrollbar-thumb {
			
				border-radius: 10px;
			}
		}
	}

</style>