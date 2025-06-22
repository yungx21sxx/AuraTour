<script setup lang="ts">

	import {mdiCalendarMonthOutline} from "@mdi/js";
	
	definePageMeta({
		layout: 'admin',
		middleware: ['admin-only']
	})
	import { ref } from 'vue'
	import DateRangePickModal from "~/modules/Common/UI/DateRangePickModal.vue";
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
		const response = await $fetch(`/api/statistics/listings`, {
			method: 'POST',
			body: {
				sortBy: sortBy.length > 0 ? sortBy[0].key : 'revenue',
				page,
				itemsPerPage,
				sortOrder: sortBy.length > 0 ? sortBy[0].order : 'desc',
				startDate: dateRange.value.start,
				endDate: dateRange.value.end
			},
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
	
	const onSelect = async (IDs: number[] | string[]) => {
      const id = IDs[0];
      const link = typeof id === "string" ? `/hotel/${id}` : `/listing/${id}`;
		await navigateTo(link, {
			open: {
				target: '_blank'
			}
		})
	}
	
	function formatDate(date: Date): string {
		const year = date.getFullYear();
		const month = String(date.getMonth() + 1).padStart(2, '0'); // Месяцы с 0 до 11
		const day = String(date.getDate()).padStart(2, '0');
		return `${year}-${month}-${day}`;
	}
	
	watch(dateRange, async () => {
		await loadItems({
			page: 1,
			itemsPerPage: 5,
			sortBy: []
		})
	}, {deep: true})

</script>

<template>
	<h1 style="text-align: center">Статистика</h1>
	<div class="date-inputs mt-8">
		<v-card class="dates" @click="datePickerModal = true">
			<v-icon :icon="mdiCalendarMonthOutline"></v-icon>
			<span v-if="dateRange.start && dateRange.end">{{formatDate(dateRange.start)}} - {{formatDate(dateRange.end)}}</span>
			<span v-else>Выберите диапазон</span>
		</v-card>
		<DateRangePickModal v-model:range="dateRange" v-model:is-open="datePickerModal"/>
	</div>
	<v-btn @click="resetDates">Сбросить даты</v-btn>
	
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

</style>