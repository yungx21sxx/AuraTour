<script setup lang="ts">
	import {getStatusColor, getStatusIcon, getStatusText, beautifyDates} from "~/modules/Admin/Booking/utils";
	import {mdiCalendarMonthOutline, mdiMapMarker, mdiPencil, mdiWhatsapp} from "@mdi/js";
	import {useAuthUser} from "~/modules/Auth/composables/useAuthUser";
	import {parsePhoneNumber} from "libphonenumber-js";

	definePageMeta({
		layout: 'lk',
		middleware: ['auth-user-only']
	})
	
	const authUser = useAuthUser();
	
	const {data: user, refresh} = await useAsyncData('user-full-info', () => $fetch(`/api/users/${authUser.value?.id}/main-info`));
	const deleteConfirmSnackBar = ref(false);
	
	const deleteBooking = async (bookingId: number) => {
		deleteConfirmSnackBar.value = false;
		await $fetch(`/api/bookings/${bookingId}`, {
			method: "DELETE"
		})
	}
	
	const whatsLink = (booking) => `whatsapp://send?phone=${booking.managedBy.phone}&text=Здравствуйте! Расскажите подробнее про: ${booking.listing.title}. https://aura-tour-abkhazia.ru/listing/${booking.listing.id}`

</script>

<template>
	<h2 class="title">
		Мои бронирования
	</h2>
	<div v-for="booking in user.userBookings" :key="booking.id" class="w-full bg-md3-surface rounded-2xl mb-4 shadow-md overflow-hidden p-4 md:flex md:justify-between md:items-start gap-6">
		<!-- Левая колонка: фото и инфа -->
		<div class="md:flex md:gap-4 md:w-2/3">
			<img :src="booking.listing.photo" alt="Фото объекта" class="w-full md:w-48 h-32 md:h-32 object-cover rounded-lg" />
			
			<div class="mt-4 md:mt-0">
				<h2 class="text-xl font-semibold text-gray-900">{{ booking.listing.title }}</h2>
				<div class="flex items-center  text-gray-800 mt-2" v-if="booking.roomId">Номер: {{ booking.room.name }}</div>
				<div class="flex items-center text-sm text-gray-600 mt-2">
					<v-icon small class="mr-1" :icon="mdiCalendarMonthOutline" />
					{{ beautifyDates(booking.checkIn) }} – {{ beautifyDates(booking.checkOut) }}
				</div>
				
				
				
				<p class="text-sm text-gray-500 mt-1">Создано: {{ beautifyDates(booking.createdAt) }}</p>
				
				<div class="mt-3">
					<v-chip
						:prepend-icon="getStatusIcon(booking.status)"
						:color="getStatusColor(booking.status)"
					>
						{{ getStatusText(booking.status) }}
					</v-chip>
				</div>
			</div>
		</div>
		
		<!-- Правая колонка: контакты -->
		<div class="mt-6 md:mt-0 md:w-1/3 flex gap-4 items-start">
			<div>
				<v-avatar v-if="booking.managedBy.avatar">
					<v-img :src="booking.managedBy.avatar" />
				</v-avatar>
				<v-avatar v-else color="#7059FF" size="50">
					{{ booking.managedBy.name[0] }}
				</v-avatar>
			</div>
			
			<div>
				<div class="font-medium text-gray-900">{{ booking.managedBy.name }}</div>
				<div class="text-sm text-gray-600">
					{{ parsePhoneNumber(booking.managedBy.phone).formatNational() }}
				</div>
				
				<v-chip
					class="mt-3"
					variant="flat"
					:href="whatsLink(booking)"
					:prepend-icon="mdiWhatsapp"
					color="#2F9E45"
				>
					Написать в WhatsApp
				</v-chip>
			</div>
		</div>
	</div>
	

</template>

<style scoped lang="scss">

.contacts {
	display: flex;
	
	gap: 16px;
	margin-left: 24px;
	margin-top: 8px;
	
	.name {
		font-size: 18px;
		font-weight: bold;
		margin-bottom: 4px;
	}
}

.header {
	flex-wrap: wrap;
	display: flex;
	margin-top: 24px;
	gap: 8px;
}

.header__title {
	font-weight: bold;
	font-size: 24px;
	margin-bottom: 4px;
}

.header__img {
	width: 200px;
	height: 150px;
	object-fit: cover;
	border-radius: 8px;
}

.header__info {
	margin-left: 16px;
}

.header__name {
	font-weight: bold;
	font-size: 18px;
}

.header__dates,
.header__status {
	font-size: 16px;
	color: #666;
	display: flex;
	align-items: center;
	margin-top: 8px;
}

@media screen and (max-width: 450px) {
	.header__img {
		width: 120px;
		height: 100px;
		object-fit: cover;
		border-radius: 8px;
	}
}


</style>