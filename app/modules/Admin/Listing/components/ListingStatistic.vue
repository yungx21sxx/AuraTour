<template>
	<div>
		<div class="date-inputs mt-8">
			<v-card class="dates" @click="datePickerModal = true">
				<v-icon :icon="mdiCalendarMonthOutline"></v-icon>
				<span v-if="dateRange.start && dateRange.end">{{formatDate(dateRange.start)}} - {{formatDate(dateRange.end)}}</span>
				<span v-else>Выберите диапазон</span>
			</v-card>
			<DateRangePickModal v-model:range="dateRange" v-model:is-open="datePickerModal"/>
		</div>
		<div v-if="isLoading">Загрузка данных...</div>
		<div v-else-if="error">Ошибка загрузки данных: {{ error }}</div>
		<div v-else>
<!--			<ApexCharts v-if="loaded" class="mt-4" type="line" :options="chartOptions" :series="series" />-->
			<v-container v-if="!emptyData">
				<v-row>
					<v-col
						v-for="item in series"
						:key="item.name"
						cols="12"
						md="4"
					>
						<v-card color="primary">
					
							<v-card-title><span class="text-xl">{{item.count}}</span></v-card-title>
							<v-card-subtitle>{{ item.name }}</v-card-subtitle>
							<v-card-text>
								<v-sparkline
									:model-value="item.data"
									:labels="item.labels"
									line-width="2"
									stroke-linecap="round"
									padding="8"
									height="64"
									auto-draw
								/>
							</v-card-text>
						</v-card>
					</v-col>
				</v-row>
			</v-container>
			<v-alert v-else type="info" class="mb-4" text="Нет данных"></v-alert>
		</div>
	</div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue';
import useListing from "~/modules/Listing/composables/useListing";
import {mdiCalendarMonthOutline} from "@mdi/js";
import DateRangePickModal from "~/modules/Common/UI/DateRangePickModal.vue";

const loaded = ref(false);

onMounted(() => {
	loaded.value = true;
});

interface StatisticItem {
	id: number;
	listingId: number;
	date: string;
	views: number;
	likes: number;
	favorites: number;
	bookings: number;
	submits: number;
	revenue: number;
   whatsup: number
}

const datePickerModal = ref(false)
const dateRange = ref<{ start: string; end: string }>({
	start: '',
	end: '',
});
const emptyData = ref(false);


const series = ref<{ name: string; data: number[] }[]>([]);

const isLoading = ref<boolean>(false);
const error = ref<string | null>(null);

// Функция для форматирования даты в 'yyyy-MM-dd'
function formatDate(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, '0'); // Месяцы с 0 до 11
	const day = String(date.getDate()).padStart(2, '0');
	return `${year}-${month}-${day}`;
}

// Функция для получения массива дат в диапазоне
function getDatesInRange(start: Date, end: Date): Date[] {
	const date = new Date(start.getTime());
	const dates: Date[] = [];
	
	while (date <= end) {
		dates.push(new Date(date));
		date.setDate(date.getDate() + 1);
	}
	return dates;
}

// Функция для форматирования даты для меток на графике 'dd MMM'
function formatDateLabel(date: Date): string {
	const day = String(date.getDate()).padStart(2, '0');
	const monthNames = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'];
	const month = monthNames[date.getMonth()];
	return `${day} ${month}`;
}

const {mainListingData} = useListing()
const fetchData = async (): Promise<void> => {
	isLoading.value = true;
	error.value = null;
	
	try {
		const response = await $fetch(`/api/statistics/${mainListingData.value.id}`, {
			query: {
				startDate: dateRange.value.start ? dateRange.value.start.toISOString() : null,
				endDate: dateRange.value.end ? dateRange.value.end.toISOString() : null
			}
		});
		processChartData(response.statistics);
	} catch (err) {
		console.error('Ошибка при получении данных:', err);
		error.value = 'Не удалось загрузить данные.';
	} finally {
		isLoading.value = false;
	}
};

const processChartData = (data: StatisticItem[]): void => {
	emptyData.value = !data.length;
	if (!data.length) {
		return;
	};
	
	// Сортировка данных по дате
	const sortedData = [...data].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
	
	const maxPoints = 7;
	const chunkSize = Math.ceil(sortedData.length / maxPoints);
	const grouped: StatisticItem[][] = [];
	
	for (let i = 0; i < sortedData.length; i += chunkSize) {
		grouped.push(sortedData.slice(i, i + chunkSize));
	}
	
	const views: number[] = [];
	const likes: number[] = [];
	const favorites: number[] = [];
	const bookings: number[] = [];
	const submits: number[] = [];
	const revenue: number[] = [];
	const labels: string[] = [];
   const whatsup: number[] = [];
	
	for (const group of grouped) {
		views.push(group.reduce((sum, item) => sum + item.views, 0));
		likes.push(group.reduce((sum, item) => sum + item.likes, 0));
		favorites.push(group.reduce((sum, item) => sum + item.favorites, 0));
		bookings.push(group.reduce((sum, item) => sum + item.bookings, 0));
		submits.push(group.reduce((sum, item) => sum + item.submits, 0));
		revenue.push(group.reduce((sum, item) => sum + item.revenue, 0));
      whatsup.push(group.reduce((sum, item) => sum + item.whatsup, 0))
		
		// Метка — дата первого элемента группы (можно заменить на среднюю дату)
		const firstDate = new Date(group[0].date);
		labels.push(formatDateLabel(firstDate));
	}
	
	const sum = (key: keyof StatisticItem) =>
		data.reduce((acc, item) => acc + (item[key] || 0), 0);
	
	series.value = [
		{ name: 'Просмотры', data: views, count: sum('views'), labels },
		{ name: 'Лайки', data: likes, count: sum('likes'), labels },
		{ name: 'Избранное', data: favorites, count: sum('favorites'), labels },
		{ name: 'Бронирования', data: bookings, count: sum('bookings'), labels },
		{ name: 'Заявки', data: submits, count: sum('submits'), labels },
      { name: 'WhatsUp', data: submits, count: sum('whatsup'), labels },
		// { name: 'Доход', data: revenue, count: sum('revenue'), labels },
	];
};

// Инициализируем диапазон дат на последнюю неделю
onMounted(() => {
	fetchData(); // Загружаем данные при первой загрузке
});

// Отслеживаем изменения диапазона дат
watch(
	() => dateRange.value,
	() => {
		// Проверяем, что обе даты заполнены
		if (dateRange.value.start && dateRange.value.end) {
			fetchData();
		}
	},
	{ deep: true }
);
</script>

<style scoped>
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
</style>