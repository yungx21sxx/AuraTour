<script setup lang="ts">

	import {
		mdiCalendarMonthOutline,
		mdiFileDocumentOutline,
		mdiCalendarCheck,
		mdiWhatsapp,
		mdiCurrencyRub,
		mdiCity
	} from "@mdi/js";
	
	definePageMeta({
		layout: 'admin',
		middleware: ['admin-only']
	})
	import { ref, onMounted, watch } from 'vue'
	import DateRangePickModal from "~/modules/Common/UI/DateRangePickModal.vue";
	
	// Типы для статистики городов
	interface Metrics {
		submits: number;
		bookings: number;
		whatsup: number;
		revenue: number;
	}
	
	interface ListingTypeMetrics {
		listingType: string;
		metrics: Metrics;
	}
	
	interface City {
		cityName: string;
		metrics: Metrics;
		listingTypes: ListingTypeMetrics[];
	}
	
	const datePickerModal = ref(false)
	const dateRange = ref<{ start: string | null; end: string | null }>({
		start: null,
		end: null,
	});
	
	function resetDates() {
		dateRange.value.start = null;
		dateRange.value.end = null;
	}
	
	async function fetchListings ({ page, itemsPerPage, sortBy }) {
		const body: any = {
			sortBy: sortBy.length > 0 ? sortBy[0].key : 'revenue',
			page,
			itemsPerPage,
			sortOrder: sortBy.length > 0 ? sortBy[0].order : 'desc'
		};
		
		// Добавляем даты только если они заданы и валидны
		if (dateRange.value.start && dateRange.value.end) {
			const formattedStartDate = formatDate(dateRange.value.start);
			const formattedEndDate = formatDate(dateRange.value.end);
			
			// Проверяем, что отформатированные даты валидны
			const testStartDate = new Date(formattedStartDate);
			const testEndDate = new Date(formattedEndDate);
			
			if (!isNaN(testStartDate.getTime()) && !isNaN(testEndDate.getTime())) {
				body.startDate = formattedStartDate;
				body.endDate = formattedEndDate;
			}
		}
		
		const response = await $fetch(`/api/statistics/listings`, {
			method: 'POST',
			body
		})
		return {items: response.data, total: response.pagination.totalItems}
	}
	const itemsPerPage = ref(5)
	const headers = ref([
		{
			title: 'id',
			align: 'start',
			sortable: true,
			key: 'id',
		},
		{ title: 'Название', sortable: false, key: 'title', align: 'end' },
      { title: 'Просмотры', key: 'views', align: 'end' },
      {title: 'Whats Up', key: 'whatsup', align: 'end'},
      { title: 'Заявки', key: 'submits', align: 'end' },
		{ title: 'Брони', key: 'bookings', align: 'end' },
      { title: 'Прибыль', key: 'revenue', align: 'end' },
		{ title: 'В избранных', key: 'favorites', align: 'end' },

	])
	const search = ref('')
	const serverItems = ref([])
	const loading = ref(true)
	const totalItems = ref(0)
	function loadItems ({ page, itemsPerPage, sortBy}) {
		loading.value = true
		fetchListings({ page, itemsPerPage, sortBy }).then(({ items, total }) => {
			serverItems.value = items
			totalItems.value = total
			loading.value = false
		})
	}
	const selectedListings = ref([]);
	
	// Данные для статистики по городам
	const citiesData = ref<City[]>([]);
	const allStatistics = ref<Metrics>({ submits: 0, bookings: 0, whatsup: 0, revenue: 0 });
	const citiesLoading = ref(false);
	
	const onSelect = async (IDs: number[] | string[]) => {
      const id = IDs[0];
      const link = typeof id === "string" ? `/hotel/${id}` : `/listing/${id}`;
		await navigateTo(link, {
			open: {
				target: '_blank'
			}
		})
	}
	
	// Функция для загрузки статистики по городам
	async function fetchCitiesStatistics() {
		citiesLoading.value = true;
		try {
			const body: any = {};
			if (dateRange.value.start && dateRange.value.end) {
				body.startDate = formatDate(dateRange.value.start);
				body.endDate = formatDate(dateRange.value.end);
			}
			
			const response = await $fetch('/api/statistics/cities', {
				method: 'POST',
				body
			});
			citiesData.value = response.cities;
			allStatistics.value = response.allStatistics;
		} catch (error) {
			console.error('Ошибка при загрузке статистики по городам:', error);
			citiesData.value = [];
			allStatistics.value = { submits: 0, bookings: 0, whatsup: 0, revenue: 0 };
		} finally {
			citiesLoading.value = false;
		}
	}
	
	function formatDate(date: Date | string): string {
		const dateObj = typeof date === 'string' ? new Date(date) : date;
		const year = dateObj.getFullYear();
		const month = String(dateObj.getMonth() + 1).padStart(2, '0'); // Месяцы с 0 до 11
		const day = String(dateObj.getDate()).padStart(2, '0');
		return `${year}-${month}-${day}`;
	}
	
	watch(dateRange, async () => {
		await loadItems({
			page: 1,
			itemsPerPage: 5,
			sortBy: []
		})
		await fetchCitiesStatistics();
	}, {deep: true})
	
	// Загружаем данные при инициализации
	onMounted(async () => {
		await fetchCitiesStatistics();
	});

</script>

<template>
	<h1 class="text-center">Статистика</h1>
	<div class="date-inputs mt-8">
		<v-card class="dates" @click="datePickerModal = true">
			<v-icon :icon="mdiCalendarMonthOutline"></v-icon>
			<span v-if="dateRange.start && dateRange.end">{{formatDate(dateRange.start)}} - {{formatDate(dateRange.end)}}</span>
			<span v-else>Выберите диапазон</span>
		</v-card>
		<DateRangePickModal v-model:range="dateRange" v-model:is-open="datePickerModal"/>
	</div>
	<v-btn @click="resetDates">Сбросить даты</v-btn>
	
	<!-- Статистика по городам -->
	<div class="mt-8">
		<h2 class="mb-4">Статистика по городам</h2>
		<v-progress-circular v-if="citiesLoading" indeterminate color="primary" class="mb-4"></v-progress-circular>
		
		<!-- Общая статистика -->
		<div v-if="!citiesLoading" class="mb-8">
			<h3 class="mb-4 text-2xl font-bold text-center">Общая статистика</h3>
			<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 statistics-cards">
				<div>
					<v-card class="statistics-card statistics-card--submits" elevation="6" rounded="lg">
						<v-card-text class="text-center p-6">
							<v-icon size="48" class="mb-3" color="orange-darken-2" :icon="mdiFileDocumentOutline"></v-icon>
							<div class="text-3xl font-bold mb-2">{{ allStatistics.submits }}</div>
							<div class="text-lg text-gray-600">Всего заявок</div>
						</v-card-text>
					</v-card>
				</div>
				<div>
					<v-card class="statistics-card statistics-card--bookings" elevation="6" rounded="lg">
						<v-card-text class="text-center p-6">
							<v-icon size="48" class="mb-3" color="green-darken-2" :icon="mdiCalendarCheck"></v-icon>
							<div class="text-3xl font-bold mb-2">{{ allStatistics.bookings }}</div>
							<div class="text-lg text-gray-600">Всего броней</div>
						</v-card-text>
					</v-card>
				</div>
				<div>
					<v-card class="statistics-card statistics-card--whatsapp" elevation="6" rounded="lg">
						<v-card-text class="text-center p-6">
							<v-icon size="48" class="mb-3" color="green-darken-3" :icon="mdiWhatsapp"></v-icon>
							<div class="text-3xl font-bold mb-2">{{ allStatistics.whatsup }}</div>
							<div class="text-lg text-gray-600">Всего WhatsApp</div>
						</v-card-text>
					</v-card>
				</div>
				<div>
					<v-card class="statistics-card statistics-card--revenue" elevation="6" rounded="lg">
						<v-card-text class="text-center p-6">
							<v-icon size="48" class="mb-3" color="purple-darken-2" :icon="mdiCurrencyRub"></v-icon>
							<div class="text-3xl font-bold mb-2">{{ allStatistics.revenue.toFixed(2) }}₽</div>
							<div class="text-lg text-gray-600">Общая прибыль</div>
						</v-card-text>
					</v-card>
				</div>
			</div>
		</div>
		
		<div v-if="!citiesLoading && citiesData.length > 0" class="cities-statistics">
			<h3 class="mb-6 text-2xl font-bold">Статистика по городам</h3>
			<v-expansion-panels variant="accordion" multiple class="cities-panels">
				<v-expansion-panel v-for="city in citiesData" :key="city.cityName" elevation="2" class="mb-4">
					<v-expansion-panel-title class="city-panel-title">
						<div class="flex items-center justify-between w-full">
							<div class="flex items-center">
								<v-icon class="mr-3" color="primary" :icon="mdiCity"></v-icon>
								<span class="text-xl font-bold">{{ city.cityName }}</span>
							</div>
							<div class="flex gap-2 flex-wrap">
								<v-chip size="small" color="orange" variant="outlined">
									{{ city.metrics.submits }} заявок
								</v-chip>
								<v-chip size="small" color="green" variant="outlined">
									{{ city.metrics.bookings }} броней
								</v-chip>
								<v-chip size="small" color="purple" variant="outlined">
									{{ city.metrics.revenue.toFixed(0).toLocaleString() }}₽
								</v-chip>
							</div>
						</div>
					</v-expansion-panel-title>
					<v-expansion-panel-text class="p-6">
						<!-- Общие показатели города -->
						<div class="city-metrics mb-8">
							<h4 class="mb-4 text-xl font-bold">Общие показатели:</h4>
							<div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
								<div>
									<v-card class="text-center p-4 city-metric-card" color="orange-lighten-5" elevation="2">
										<v-icon class="mb-3" size="32" color="orange-darken-2" :icon="mdiFileDocumentOutline"></v-icon>
										<div class="text-2xl font-bold mb-1">{{ city.metrics.submits }}</div>
										<div class="text-sm text-gray-600">Заявки</div>
									</v-card>
								</div>
								<div>
									<v-card class="text-center p-4 city-metric-card" color="green-lighten-5" elevation="2">
										<v-icon class="mb-3" size="32" color="green-darken-2" :icon="mdiCalendarCheck"></v-icon>
										<div class="text-2xl font-bold mb-1">{{ city.metrics.bookings }}</div>
										<div class="text-sm text-gray-600">Брони</div>
									</v-card>
								</div>
								<div>
									<v-card class="text-center p-4 city-metric-card" color="green-lighten-4" elevation="2">
										<v-icon class="mb-3" size="32" color="green-darken-3" :icon="mdiWhatsapp"></v-icon>
										<div class="text-2xl font-bold mb-1">{{ city.metrics.whatsup }}</div>
										<div class="text-sm text-gray-600">WhatsApp</div>
									</v-card>
								</div>
								<div>
									<v-card class="text-center p-4 city-metric-card" color="purple-lighten-5" elevation="2">
										<v-icon class="mb-3" size="32" color="purple-darken-2" :icon="mdiCurrencyRub"></v-icon>
										<div class="text-2xl font-bold mb-1">{{ city.metrics.revenue.toFixed(2) }}₽</div>
										<div class="text-sm text-gray-600">Прибыль</div>
									</v-card>
								</div>
							</div>
						</div>
						
						<!-- Показатели по типам жилья -->
						<div v-if="city.listingTypes.length > 0">
							<h4 class="mb-4 text-xl font-bold">По типам жилья:</h4>
							<v-expansion-panels variant="popout" class="listing-types-panels">
								<v-expansion-panel v-for="listingType in city.listingTypes" :key="listingType.listingType" elevation="1" class="mb-2">
									<v-expansion-panel-title class="listing-type-title">
										<div class="flex items-center justify-between w-full">
											<span class="font-medium">{{ listingType.listingType }}</span>
											<v-chip size="small" color="primary" variant="flat">
												{{ listingType.metrics.submits + listingType.metrics.bookings + listingType.metrics.whatsup }} активностей
											</v-chip>
										</div>
									</v-expansion-panel-title>
									<v-expansion-panel-text class="p-4">
										<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
											<div>
												<v-card class="text-center p-3 listing-type-metric" color="orange-lighten-5" elevation="1">
													<div class="text-xl font-bold mb-1">{{ listingType.metrics.submits }}</div>
													<div class="text-sm">Заявки</div>
												</v-card>
											</div>
											<div>
												<v-card class="text-center p-3 listing-type-metric" color="green-lighten-5" elevation="1">
													<div class="text-xl font-bold mb-1">{{ listingType.metrics.bookings }}</div>
													<div class="text-sm">Брони</div>
												</v-card>
											</div>
											<div>
												<v-card class="text-center p-3 listing-type-metric" color="blue-lighten-5" elevation="1">
													<div class="text-xl font-bold mb-1">{{ listingType.metrics.whatsup }}</div>
													<div class="text-sm">WhatsApp</div>
												</v-card>
											</div>
											<div>
												<v-card class="text-center p-3 listing-type-metric" color="purple-lighten-5" elevation="1">
													<div class="text-xl font-bold mb-1">{{ listingType.metrics.revenue.toFixed(2) }}₽</div>
													<div class="text-sm">Прибыль</div>
												</v-card>
											</div>
										</div>
									</v-expansion-panel-text>
								</v-expansion-panel>
							</v-expansion-panels>
						</div>
					</v-expansion-panel-text>
				</v-expansion-panel>
			</v-expansion-panels>
		</div>
		
		<v-alert v-if="!citiesLoading && citiesData.length === 0" type="info" class="mt-4">
			Нет данных для отображения за выбранный период
		</v-alert>
	</div>
	
	<h2 class="mt-8 mb-4">Статистика по объектам</h2>
	<v-data-table-server
		class="mt-8"
		v-model:items-per-page="itemsPerPage"
		v-model="selectedListings"
		select-strategy="single"
		show-select
		@update:modelValue="onSelect"
		:headers="headers"
		:items="serverItems"
		:items-length="totalItems"
		:loading="loading"
		:search="search"
		item-value="id"
		@update:options="loadItems"
	></v-data-table-server>
</template>

<style scoped lang="scss">

.date-inputs {
	display: flex;
	justify-content: space-between;
	margin-bottom: 20px;
}

.date-inputs input {
	width: 48%;
}

@media (max-width: 600px) {
	.date-inputs {
		flex-direction: column;
	}
	.date-inputs input {
		width: 100%;
		margin-bottom: 10px;
	}
}

.dates {
	width: 100%;
	background: #F0F3F7 !important;
	border-radius: 8px;
	box-shadow: none !important;
	padding: 12px 12px;
	display: flex;
	align-items: center;
	gap: 8px;
	color: #333D46;
	margin-bottom: 16px;
}

// Стили для общей статистики
.statistics-cards {
	.statistics-card {
		transition: all 0.3s ease;
		border-radius: 16px !important;
		
		&:hover {
			transform: translateY(-4px);
			box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15) !important;
		}
		
		&--submits {
			background: linear-gradient(135deg, #fff3e0 0%, #ffe0b2 100%);
			border-left: 4px solid #ff9800;
		}
		
		&--bookings {
			background: linear-gradient(135deg, #e8f5e8 0%, #c8e6c9 100%);
			border-left: 4px solid #4caf50;
		}
		
		&--whatsapp {
			background: linear-gradient(135deg, #e0f2f1 0%, #b2dfdb 100%);
			border-left: 4px solid #009688;
		}
		
		&--revenue {
			background: linear-gradient(135deg, #f3e5f5 0%, #e1bee7 100%);
			border-left: 4px solid #9c27b0;
		}
	}
}

// Стили для панелей городов
.cities-statistics {
	margin-top: 2rem;
	
	.cities-panels {
		gap: 1rem;
	}
	
	.city-panel-title {
		padding: 16px 20px !important;
		background: linear-gradient(135deg, #f8f9fa 0%, #e9ecef 100%);
		border-radius: 8px 8px 0 0;
		
		&:hover {
			background: linear-gradient(135deg, #e9ecef 0%, #dee2e6 100%);
		}
	}
	
	.city-metric-card {
		transition: all 0.2s ease;
		border-radius: 12px !important;
		min-height: 120px;
		
		&:hover {
			transform: translateY(-2px);
			box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1) !important;
		}
	}
	
	.listing-types-panels {
		margin-top: 1rem;
		
		.listing-type-title {
			background: #fafafa;
			padding: 0.75rem 1rem;
			
			&:hover {
				background: #f5f5f5;
			}
		}
		
		.listing-type-metric {
			transition: all 0.2s ease;
			border-radius: 8px !important;
			min-height: 80px;
			
			&:hover {
				transform: scale(1.02);
			}
		}
	}
}

// Улучшенные отступы для панелей
:deep(.v-expansion-panel-text__wrapper) {
	padding: 1.5rem !important;
}

.cities-panels {
	:deep(.v-expansion-panel) {
		margin-bottom: 1rem;
		border-radius: 12px;
		overflow: hidden;
	}
}

.listing-types-panels {
	:deep(.v-expansion-panel-text__wrapper) {
		padding: 1rem !important;
	}
}

// Адаптивность для мобильных устройств
@media (max-width: 768px) {
	.statistics-cards {
		.statistics-card {
			margin-bottom: 16px;
		}
	}
	
	.cities-statistics {
		.city-panel-title {
			padding: 0.75rem 1rem !important;
		}
		
		.city-metric-card {
			min-height: 100px;
			padding: 0.75rem;
		}
		
		.listing-type-metric {
			min-height: 70px;
			padding: 0.5rem;
		}
	}
}

</style>