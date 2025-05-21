<script setup lang="ts">
	import type {ListingBookingItemAdminResponse} from "~/modules/Admin/Listing/types/response.types";
	import {Calendar} from "v-calendar";
	import useBooking from "~/modules/Booking/composables/useBooking";
	import BtnPrimary from "~/modules/Common/UI/BtnPrimary.vue";
	import BtnSecondary from "~/modules/Common/UI/BtnSecondary.vue";
	import {
		mdiCalendarMonthOutline,
		mdiClockOutline,
		mdiCheckCircle,
		mdiCancel,
		mdiCheckCircleOutline,
		mdiHelpCircle,
		mdiPencil,
		mdiClose, mdiTrashCanOutline
	} from '@mdi/js';
	import BookingCreateOrUpdateModal from "~/modules/Admin/Listing/components/BookingCreateOrUpdateModal.vue";
	import type { CloseDatesResponse } from "~/types/booking.types";
	type DateRangeType = 'BOOKING' | 'CLOSED';

	interface LocalBookingItemAdminResponse extends ListingBookingItemAdminResponse {
		type: DateRangeType;
	}

	interface LocalCloseDatesResponse extends CloseDatesResponse {
		type: DateRangeType;
	}

	
	const isOpen = defineModel<boolean>('isOpen');
	
	const {bookings, closedDates} = defineProps<{
		bookings: ListingBookingItemAdminResponse[],
		closedDates: CloseDatesResponse[]
	}>()
	const {isMobile} = useDevice();
	const {beautifyDate, describedGroup} = useBooking();
	
	
	const bookingCreateOrUpdateModalOpen = ref(false);
	
	const bookingToUpdate = ref<ListingBookingItemAdminResponse | null>(null);
	const createBooking = () => {
		bookingToUpdate.value = null;
		bookingCreateOrUpdateModalOpen.value = true
	}
	
	const updateBooking = (booking: ListingBookingItemAdminResponse) => {
		bookingToUpdate.value = booking;
		bookingCreateOrUpdateModalOpen.value = true
	}
	
	const onSaveHandler = async () => {
		bookingCreateOrUpdateModalOpen.value = false;
		await refreshNuxtData('listing-bookings');
	}
	

	const bookingsAndClosedDates = computed<(LocalBookingItemAdminResponse | LocalCloseDatesResponse)[] | null>(() => {
		if (!bookings && !closedDates) return null;
		
		const bookingsAndClosedDates = [
			...bookings.map(i => ({...i, type: 'BOOKING' as DateRangeType})), 
			...closedDates.map(i => ({...i, type: 'CLOSED' as DateRangeType})),
		];

		return bookingsAndClosedDates;
	})

	const bookingCalendar = computed(() => {
		if (!bookingsAndClosedDates.value) return [];

		return bookingsAndClosedDates.value.map((i: LocalBookingItemAdminResponse | LocalCloseDatesResponse) => {
			const baseAttributes = {
				highlight: {
					fillMode: 'light' as const,
					contentClass: 'italic',
				},
				dates: [[i.checkIn, i.checkOut]] as [Date, Date][],
				popover: true as const,
				bookingData: i,
			};

			if (i.type === 'BOOKING') {
				const booking = i as LocalBookingItemAdminResponse;
				return {
					...baseAttributes,
					highlight: {
					...baseAttributes.highlight,
					color: getStatusColor(booking.status),
					},
					dot: getStatusColor(booking.status),
				};
			} else {
			return {
				...baseAttributes,
				highlight: {
					...baseAttributes.highlight,
					color: 'gray',
				},
				dot: 'gray' as const,
			};
			}
		});
	});
	
	const booking = ref<ListingBookingItemAdminResponse | null>(null);
	const bookingDetailsModal = ref(false);
	
	function openBookingDetails(selectedBooking: ListingBookingItemAdminResponse) {
		booking.value = selectedBooking;
		bookingDetailsModal.value = true;
	}
	
	function getStatusText(status: string) {
		switch (status) {
			case 'PENDING':
				return 'В ожидании';
			case 'CONFIRMED':
				return 'Подтверждено';
			case 'CANCELLED':
				return 'Отменено';
			case 'COMPLETED':
				return 'Завершено';
			default:
				return 'Неизвестно';
		}
	}
	
	function getStatusIcon(status: string) {
		switch (status) {
			case 'PENDING':
				return mdiClockOutline;
			case 'CONFIRMED':
				return mdiCheckCircleOutline;
			case 'CANCELLED':
				return mdiCancel;
			case 'COMPLETED':
				return mdiCheckCircle;
			default:
				return mdiHelpCircle;
		}
	}
	
	function getStatusColor(status: string) {
		switch (status) {
			case 'PENDING':
				return 'orange';
			case 'CONFIRMED':
				return 'green';
			case 'CANCELLED':
				return 'red';
			case 'COMPLETED':
				return 'blue';
			default:
				return 'grey';
		}
	}

	const deleteClosedDates = async (closedDate: CloseDatesResponse) => {
		await $fetch(`/api/bookings/closed-dates/${closedDate.id}`, {
			method: 'DELETE',
		});
		await refreshNuxtData('closed-dates');
	}
	
</script>

<template>
	<v-dialog v-model="isOpen" fullscreen >
		<v-card>
			<v-toolbar>
				<v-btn :icon="mdiClose" @click="isOpen = false"></v-btn>
				<v-toolbar-title>Календарь бронирований</v-toolbar-title>
			</v-toolbar>
			<div class="mt-4">
				<div class="wrapper overflow-visible overflow-y-scroll">
					<div class="space-x-2 flex flex-nowrap">
						<v-chip
							:prepend-icon="getStatusIcon('PENDING')"
							:color="getStatusColor('PENDING')"
							class="w-fit"
							block
						>В ожидании</v-chip>
						<v-chip
							:prepend-icon="getStatusIcon('CONFIRMED')"
							:color="getStatusColor('CONFIRMED')"
							block
						>Подтверждено</v-chip>
						<v-chip
							:prepend-icon="getStatusIcon('CANCELLED')"
							:color="getStatusColor('CANCELLED')"
							block
						>Отменено</v-chip>
						<v-chip
							:prepend-icon="getStatusIcon('COMPLETED')"
							:color="getStatusColor('COMPLETED')"
							block
						>Завершено</v-chip>
					</div>
					<p class="text-slate-600 text-sm mt-4">Количество точек под датой - означает количество броней, которые на нее приходятся. Нажмите на дату, чтобы посмотреть подробную информацию.</p>
					<v-divider class="my-4"></v-divider>
					<h3>Календарь бронирований</h3>
					<Calendar
						class="mt-4 calendar"
						:attributes="bookingCalendar"
					
						expanded
						:rows="isMobile ? 4 : 2"
						:columns="isMobile ? 1 : 2"
					>
						<template #day-popover="{ attributes }">
							<div>
								<div class="popover-content min-w-[200px]" style="padding: 8px">
									<div
										v-for="attr in attributes"
										class="mb-6"
									>
										<div class="mb-2" v-if="attr.bookingData.type === 'BOOKING'">
		
											<div class="header__info">
												<div class="header__name">
													{{ attr.bookingData.userName }} {{ attr.bookingData.userSurname }}
												</div>
												<div class="header__dates">
													<v-icon small class="mr-1" :icon="mdiCalendarMonthOutline"></v-icon>
													{{ beautifyDate(attr.bookingData.checkIn) }} - {{ beautifyDate(attr.bookingData.checkOut) }}
												</div>
												<div class="header__status mb-4">
													<v-chip
														:prepend-icon="getStatusIcon('CONFIRMED')"
														:color="getStatusColor('CONFIRMED')"
														v-if="attr.bookingData?.isLandlordCreated">Закрыто владельцем</v-chip>
													<v-chip
														:prepend-icon="getStatusIcon(attr.bookingData.status)"
														:color="getStatusColor(attr.bookingData.status)"
														v-else
													>{{ getStatusText(attr.bookingData.status) }}</v-chip>
												</div>
												<v-btn block @click="openBookingDetails(attr.bookingData)">
													Подробнее
												</v-btn>
											</div>
											
										</div>
										<div   v-else>
											<p class="mb-4">Комментарий: {{ attr.bookingData.comment || '-' }}</p>
									
											<p class="mb-4" v-if="attr.bookingData.roomName">Номер: {{ attr.bookingData.roomName }}</p>
											<v-chip color="primary" v-if="attr.bookingData.closedBy === 'ADMIN'">Закрыто админом</v-chip>
											<v-chip color="primary" v-else>Закрыто отельером</v-chip>
											<v-divider></v-divider>
											<v-btn variant="outlined" color="red" class="mt-4" @click="deleteClosedDates(attr.bookingData)">Удалить</v-btn>
										</div>
										
									</div>
								
								</div>
							</div>
						</template>
					</Calendar>
				</div>
				
			</div>
			
		</v-card>
	
	</v-dialog>
	<v-dialog v-model="bookingDetailsModal" max-width="600px" :fullscreen="isMobile">
		<v-card>
			<v-toolbar>
				<v-btn :icon="mdiClose" @click="bookingDetailsModal = false"/>
				<v-toolbar-title>Детали бронирования</v-toolbar-title>
			</v-toolbar>
			<v-card-text v-if="booking">
				<div class="header gap-4">
					<v-avatar color="#7059FF">
						{{ booking.userName.charAt(0) }}
					</v-avatar>
					<div class="header__info">
						<div class="header__name">
							{{ booking.userName }} {{ booking.userSurname }}
						</div>
						<div class="header__dates">
							<v-icon small class="mr-1" :icon="mdiCalendarMonthOutline"></v-icon>
							{{ beautifyDate(booking.checkIn) }} - {{ beautifyDate(booking.checkOut) }}
						</div>
						<div class="header__status">
							<v-chip
								:prepend-icon="getStatusIcon(booking.status)"
								:color="getStatusColor(booking.status)"
							>{{ getStatusText(booking.status) }}</v-chip>
						</div>
					</div>
				</div>
				<div class="details">
					<div class="details__item" v-if="booking.room">
						<strong>Номер:</strong> {{ booking.room ? booking.room.name : 'Не указано' }}
					</div>
					<div class="details__item">
						<strong>Телефон:</strong> {{ booking.userPhone }}
					</div>
					<div class="details__item">
						<strong>Взрослые:</strong> {{ booking.adults }}
					</div>
					<div class="details__item" v-if="booking.childrens > 0">
						<strong>Дети:</strong> {{ booking.childrens }}
					</div>
					<div class="details__item" v-if="booking.comment">
						<strong>Комментарий:</strong> {{ booking.comment }}
					</div>
					<div class="details__item" v-if="booking.transfer">
						<strong>Трансфер:</strong> Да
						<div v-if="booking.transferComment">
							<strong>Комментарий к трансферу:</strong> {{ booking.transferComment }}
						</div>
					</div>
					<div class="details__item">
						<strong>Количество ночей:</strong> {{ booking.nightsCount }}
					</div>
					<div class="details__item details__item_bonus" v-if="booking.bonusApplied">
						<strong>Общая цена:</strong> <span>{{booking.totalPriceWithBonus}} руб.</span><strike>{{ booking.totalPrice }} руб.</strike>
					</div>
					<div class="details__item" v-else>
						<strong>Общая цена:</strong> {{ booking.totalPrice }} руб.
					</div>
					<div class="details__item details__item_bonus" v-if="booking.bonusApplied">
						<strong>Предоплата:</strong> <span>{{booking.prepayWithBonus}} руб.</span><strike>{{ booking.prepay }}  руб.</strike>
					</div>
					<div class="details__item" v-else>
						<strong>Предоплата:</strong> {{ booking.prepay }} руб.
					</div>
					<div class="details__item" v-if="booking.bonusApplied">
						<strong>Использовано бонусов:</strong> {{ booking.bonusAppliedCount }}
					</div>
					<!-- Информация о пользователе -->
					<div class="details__user" v-if="booking.user">
						<v-divider class="my-4"></v-divider>
						<h3>Информация о пользователе</h3>
						<div class="details__item">
							<strong>Пользователь:</strong> {{ booking.user.name }} {{ booking.user.surname }}
						</div>
						<div class="details__item">
							<strong>Email:</strong> {{ booking.user.email }}
						</div>
						<div class="details__item">
							<strong>Телефон:</strong> {{ booking.user.phone }}
						</div>
						<div class="details__item">
							<strong>Бонусные баллы:</strong> {{ booking.user.bonusPoints }}
						</div>
					</div>
					<BtnPrimary :prepend-icon="mdiPencil" @click="updateBooking(booking)">Редактировать</BtnPrimary>
					<v-btn variant="elevated" color="red" :prepend-icon="mdiTrashCanOutline">Удалить</v-btn>
				</div>
			</v-card-text>
		</v-card>
	</v-dialog>
	<BookingCreateOrUpdateModal
		v-model:is-open="bookingCreateOrUpdateModalOpen"
		:booking-to-update="bookingToUpdate"
		@onSave="onSaveHandler"
	/>
</template>

<style scoped lang="scss">
.header {
	display: flex;
	align-items: center;
}



.header__name {
	font-weight: bold;
	font-size: 18px;
}

.header__dates,
.header__status {
	font-size: 14px;
	color: #666;
	display: flex;
	align-items: center;
	margin-top: 8px;
}

.details {
	margin-top: 16px;
}

.details__item {
	margin-bottom: 8px;
	> * {
		margin-right:  8px;
	}
}

.details__user h3 {
	margin-bottom: 12px;
}

</style>