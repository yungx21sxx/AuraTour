<script setup lang="ts">
	import type {RoomCategory, AleanPricePeriod} from "#shared/types/response/alean.response";
	
	import useListing from "~/modules/Listing/composables/useListing";
	import useGallery from "~/modules/Listing/composables/useGallery";
	import BtnPrimary from "~/modules/Common/UI/BtnPrimary.vue";
	import useListingBooking from "~/modules/Listing/composables/useListingBooking";
	import {mdiCalendar} from "@mdi/js";
	import {getWordWithProperEnding, formatDays, getRoomString} from "~/utils/utils";
	import FitIcon from "~/modules/Listing/icons/FitIcon.vue";
	import RoomsIcon from "~/modules/Listing/icons/RoomsIcon.vue";
	import BedIcon from "~/modules/Listing/icons/BedIcon.vue";
	import useBonus from "~/modules/Listing/composables/useBonus";
	import {useAuthUser} from "~/modules/Auth/composables/useAuthUser";
	
	const {aleanListing, availableRoomsWithPrices} = useListing();
	const {openSetDateModal, openBookingModal, chosenRoomId, listingBookingConfirmModal} = useListingBooking()
	const {currentPhoto} = useGallery()
	const {applyBonus} = useBonus()
	
	function openGalleryModal(roomId: number, photoIndex: number) {
		currentPhoto.value.room = {roomId, photoIndex}
		currentPhoto.value.modal = true
	}
	
	
	const authUser = useAuthUser()
	
	const props = defineProps<{
		room: RoomCategory
	}>();

   function formatAccommodationString(input: string): string {
      return input
          // Добавляем пробел между цифрой и словом (если его нет)
          .replace(/(\d)([а-яА-Я])/g, '$1 $2')
          // Добавляем пробел до "на дополнительное место", если его нет
          .replace(/\s*\+\s*/g, ' + ')
          // Убираем лишние пробелы по краям
          .replace(/\s+/g, ' ')
          .trim();
   }
	
	const showPrices = ref(false);
	const priceContainer = ref(null);
	watch(showPrices, async (newValue) => {
		await nextTick(); // Ждём обновления DOM
		if (newValue) {
			priceContainer.value.style.maxHeight = priceContainer.value.scrollHeight + "px";
		} else {
			priceContainer.value.style.maxHeight = "0px";
		}
	});
	
	const togglePrices = () => showPrices.value = !showPrices.value;
	
	
	const months = [
		"января", "февраля", "марта", "апреля", "мая", "июня",
		"июля", "августа", "сентября", "октября", "ноября", "декабря"
	];
	
	const formattedPricePeriods = computed(() => {
		if (!props.room.pricePeriods || props.room.pricePeriods.length === 0)
			return []
		
		const { pricePeriods } = props.room;
		return pricePeriods
			.map((period) => {
				const startDate = new Date(period.startDate);
				const endDate = new Date(period.endDate);
				const startDay = startDate.getDate();
				const startMonth = startDate.getMonth();
				const endDay = endDate.getDate();
				const endMonth = endDate.getMonth();
				
				const start = `${startDay} ${months[startMonth]}`;
				const end = `${endDay} ${months[endMonth]}`;
				const range = startMonth === endMonth ? `${start} - ${end}` : `${start} - ${end}`;
				return { price: period.price, range };
			})
			.sort((a, b) => {
				// Сортируем по диапазону дат
				return a.range.localeCompare(b.range);
			});
	});
	
	// Получаем структурированный список удобств из InteriorList
	const interiorList = computed(() => {
		if (!props.room.InteriorList) return [];
		
		return props.room.InteriorList.map(item => ({
			name: item.Name || '',
			contentList: item.ContentList || []
		}));
	});
	
	// Плоский список удобств для обратной совместимости
	const amenities = computed(() => {
		if (!props.room.InteriorList) return [];
		
		return props.room.InteriorList
			.flatMap(item => {
				const items = [];
				if (item.Name) items.push(item.Name);
				if (item.ContentList) {
					item.ContentList.forEach(subItem => {
						if (subItem.Name) items.push(subItem.Name);
					});
				}
				return items;
			});
	});
	
	// Получаем фотографии номера
	const photos = computed(() => {
		if (!props.room.RoomImageList) return [];
		
		return props.room.RoomImageList.map((image, index) => ({
			id: index,
			urlMin: image.Url,
			url: image.Url,
			description: image.Description || ''
		}));
	});
</script>

<template>
		<v-expansion-panel
			:key="room.id"
			:class="['room', {
				'no-photos': !room.RoomImageList || room.RoomImageList.length === 0
			}]"
			tag="div"
		>
			<v-expansion-panel-title>
				<div class="flex-1 w-full">
					<h3 class="room__title mb-1 text-lg font-semibold text-gray-800">{{room.RoomCategoryName || room.RoomCategoryShortName}}</h3>
					<div class="room__title-info flex gap-4 text-gray-600 text-sm" v-if="room.BaseSeatQuantity || room.RoomArea">
						<span v-if="room.BaseSeatQuantity">{{getWordWithProperEnding(parseInt(room.BaseSeatQuantity), 'место')}}</span>
						<span v-if="room.RoomArea">{{room.RoomArea}} м<sup>2</sup></span>
					</div>
					<div class="flex mt-4 gap-4 justify-between md:items-center max-md:flex-col" v-if="room.calculatedPrices">
						<div class="order__info">
							<div class="order__price">
								<div class="price font-bold text-xl">от {{room.calculatedPrices[0]?.totalPrice?.toLocaleString('ru-RU')}} ₽</div>
								<span class="order__price_info">Цена за {{formatDays(room.calculatedPrices[0]?.nightsCount)}}</span>
							</div>
						</div>
						<div class="flex gap-4 max-md:flex-col-reverse max-md:gap-2">
							<v-btn
								variant="tonal"
								class="order__btn"
							>
								Подробнее
							</v-btn>
<!--							<BtnPrimary-->
<!--								class="order__btn z-[100]"-->
<!--								@click.stop="openBookingModal(room.id)"-->
<!--							>-->
<!--								Оставить заявку-->
<!--							</BtnPrimary>-->
						</div>
						
					</div>
					
				</div>
			</v-expansion-panel-title>

			<v-expansion-panel-text class="room-content">
				<div class="room__main">
               <div v-if="room.calculatedPrices" class="pb-4 px-2">
                  <div
                      v-for="prices of room.calculatedPrices"

                      class="flex flex-col md:flex-row justify-between gap-4 mt-4 md:items-center border rounded-2xl p-4 shadow-sm"
                  >
                     <!-- Информация о цене и размещении -->
                     <div class="flex flex-col gap-2">
                        <div class="text-xl font-bold text-gray-900">
                           {{ prices.totalPrice.toLocaleString('ru-RU') }} ₽
                        </div>
                        <span class="text-sm text-gray-500">
                           Цена за {{ formatDays(prices.nightsCount) }}
                         </span>
                        <p class="text-base text-gray-700">
                           {{ prices.packetName }}
                        </p>
                        <p class="text-base text-gray-700">
                           <strong class="mr-1">Вариант размещения:</strong>
                           {{ formatAccommodationString(prices.placingName) }}
                        </p>
                     </div>

                     <!-- Кнопка действия -->
                     <div class="flex-shrink-0">
                        <BtnPrimary
                            class="order__btn z-[100] w-full md:w-auto"
                            @click.stop="openBookingModal(room.id, prices)"
                            aria-label="Оставить заявку на бронирование"
                        >
                           Оставить заявку
                        </BtnPrimary>
                     </div>
                  </div>

               </div>

					<v-carousel
						class="room__carousel rounded-lg ml--4 mr--4"
						hide-delimiters
						show-arrows="hover"
						v-if="room.RoomImageList && room.RoomImageList.length > 0"
					>
						<v-carousel-item
							v-for="(photo, index) of room.RoomImageList"
							:key="index"
							:src="photo.Url"
							@click="openGalleryModal(room.id, index)"
							cover
						></v-carousel-item>
					</v-carousel>
					<div class="p-4">
						<v-btn
							variant="tonal"
							:prepend-icon="mdiCalendar"
							class="mt-2"
							@click="togglePrices"
							v-if="room.pricePeriods && room.pricePeriods.length > 0"
						>
							<v-fade-transition mode="out-in">
								<span :key="showPrices">{{ showPrices ? 'Скрыть цены' : 'См. все цены' }}</span>
							</v-fade-transition>
						</v-btn>
						<v-scroll-y-transition>
							<div
								ref="priceContainer"
								:class="{ expanded: showPrices }"
								class="overflow-hidden max-h-0 transition-all duration-300 ease-in-out"
							>
								<v-table>
									<thead>
									<tr>
										<th class="text-left">Дата</th>
										<th class="text-left">Цена</th>
									</tr>
									</thead>
									<tbody>
									<tr v-for="period of formattedPricePeriods" :key="period.range">
										<td>{{ period.range }}</td>
										<td>{{ period.price.toLocaleString('ru-RU') }} ₽</td>
									</tr>
									</tbody>
								</v-table>
							</div>
						</v-scroll-y-transition>
						
						<div class="mt-6">
							<div class="">
								<InfoRow label="Тип номера" :value="room.RoomTypeName" />
								<InfoRow label="Доп. место" :value="room.ExtSeatKind" />
								<InfoRow label="Кол-во осн. мест" :value="room.BaseSeatQuantity" />
								<InfoRow label="Кол-во доп. мест" :value="room.ExtSeatQuantity" />
								<InfoRow label="Площадь" v-if="room.RoomArea" :value="`${room.RoomArea} м²`" />
							</div>
							
							<ContentTree v-if="room.InteriorList" :list="room.InteriorList" />
						</div>
					
					</div>
					
				</div>
			
			</v-expansion-panel-text>
		</v-expansion-panel>
	
</template>

<style scoped lang="scss">



.room-panels {
	margin-bottom: 16px;
	
	:deep(.v-expansion-panel-title) {
		padding: 16px;
	}
	
	:deep(.v-expansion-panel-text__wrapper) {
		padding: 0 16px 16px;
	}
}

.chip {
	display: flex;
	align-items: center;
	gap: 8px;
	font-size: 14px;
	border-radius: 999px;
	color: #626262;
	background: #F1F3F9;
	padding: 3px 12px;
}

.rooms__title {
	margin-bottom: 8px;
}

.room {
	&.no-photos &__main {
		display: block !important;
	}
	
	&__included {
		margin-top: 8px;
		color: #6a6d81 !important;
		font-size: 14px;
        text-wrap: wrap;
        width: 100%;
	}
	

	
	&__title {
		margin-bottom: 4px;
		font-size: 18px;
		font-weight: 600;
		color: #333;
	}
	
	&__title-info {
		display: flex;
		gap: 16px;
		color: #6a6d81;
		font-size: 14px;
	}
	
	&__carousel {
		height: 320px !important;
		border-radius: 16px;
		@media screen and (max-width: 600px) {
			height: 220px !important;
		}
	}
	
	
	&__amenities {
		display: flex;
		flex-wrap: wrap;
		margin-bottom: 16px;
	}
	&__amenity {
		color: #6a6d81;
		//margin-right: 8px;
		display: flex;
		align-items: center;
		font-size: 14px;
		&:not(&_last)::after {
			align-items: center;
			content: "·";
			display: flex;
			height: 14px;
			font-size: 20px;
			justify-content: center;
			left: -14px;
			width: 14px;
		}
	}
	
	&__amenities-tree {
		margin-bottom: 16px;
		margin-top: 16px;
		
		.amenities-title {
			margin-bottom: 8px;
			font-size: 16px;
			font-weight: 500;
		}
	}
}

.order {
	display: flex;
	margin-top: 16px;
	flex-wrap: wrap;
	gap: 16px;
	justify-content: space-between;
	align-items: center;
	.price {
		font-weight: bold;
		font-size: 20px;
	}
}

.listing-chips {
	display: flex;
	flex-wrap: wrap;
	gap: 8px;
	margin-top: 12px;
}

</style>