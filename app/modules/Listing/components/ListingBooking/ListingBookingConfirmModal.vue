<script setup lang="ts">
import useListingBooking from "~/modules/Listing/composables/useListingBooking";
import useListing from "~/modules/Listing/composables/useListing";
import useBooking from "~/modules/Booking/composables/useBooking";
import type {BookingCreateDTO} from "#shared/types/dto/booking.dto";
import useTelegram from "~/composables/UseTelegram";
import {useAuthUser} from "~/modules/Auth/composables/useAuthUser";
import {
   mdiAccountOutline,
   mdiCalendarMonthOutline,
   mdiMinus,
   mdiPlus,
   mdiCircleSmall,
   mdiHelp,
   mdiCheckCircle,
   mdiClose
} from "@mdi/js";
import type {IRoomResponse} from "~/modules/Listing/types/response.types";
import type {H3Error} from "h3";
import GuestForm from "~/modules/Listing/components/ListingBooking/GuestForm.vue";

import {PREPAY_PERCENT} from "../../constans";
import {formatDays} from "~/utils/utils";
import SetGuestSelector from "~/modules/Common/Booking/SetGuestSelector.vue";


interface Guest {
   name: string;
   surname: string;
}

interface BookingFormData {
   userName: string;
   userSurname: string;
   userPhone: string;
   userEmail: string;
   comment: string;
   transfer: boolean;
   transferComment: string;
   guests: Guest[];
}
interface PriceInfo {
   nightsCount: number;
   totalPrice: number;
   prepay: number;
   atCheckIn: number;
}

const {
   listingBookingConfirmModal,
   aleanBookingPacket,
   dateModal,
   listingBookingInfo,
   openSetDateModal,
   peopleCount,
   describeGroup,
   chosenRoomId
} = useListingBooking();
const {beautifyDate, describedGroup} = useBooking()
const {listing, aleanListing, listingSourceType, mainListingData} = useListing();
const {sendBookingInfo} = useTelegram()
const {isMobileOrTablet} = useDevice();
const route = useRoute();
const pending = ref(false);

const authUser = useAuthUser();

const dates = computed(() => {
   //@ts-ignore
   const {checkIn, checkOut} = dateModal.value
   return {checkIn, checkOut};
});

let bookingFormData = ref<BookingFormData>({
   userName: authUser.value?.name || '',
   userSurname: authUser.value?.surname || '',
   userPhone: authUser.value?.phone || '',
   userEmail: authUser.value?.email || '',
   comment: '',
   transfer: false,
   transferComment: '',
   guests: []
});
const guestSetMenuIsOpen = ref(false)

const serverErrors = ref<string[]>([]);
const formRef = ref<any>();
const step = ref<number>(1);
const chosenRoom = computed(() => {
   if (!chosenRoomId.value) return null;

   if (listingSourceType.value === 'MANUAL') {
      return listing.value.rooms.find((room) => room.id === chosenRoomId.value);
   } else {
      return aleanListing.value.RoomCategoryList?.find((room) => room.id === chosenRoomId.value) || null;
   }
});

const prices = computed<PriceInfo | null>(() => {
   let nightsCount;
   let totalPrice;
   let prepay;
   let atCheckIn;

   if (chosenRoom && chosenRoom.value?.calculatedPrices) {
      nightsCount = chosenRoom.value.calculatedPrices.nightsCount;
      totalPrice = chosenRoom.value.calculatedPrices.totalPrice;
   } else if (listing.value.calculatedPrices && !chosenRoomId.value) {
      nightsCount = listing.value.calculatedPrices.nightsCount;
      totalPrice = listing.value.calculatedPrices.totalPrice;
   } else {
      return null;
   }

   prepay = parseInt((totalPrice * PREPAY_PERCENT).toFixed(0));
   atCheckIn = parseInt((totalPrice - prepay).toFixed(0));

   return {
      nightsCount,
      totalPrice,
      prepay,
      atCheckIn
   };
});

function formatDateToYMD(date: Date): string {
   const year = date.getFullYear();
   const month = `${date.getMonth() + 1}`.padStart(2, '0'); // Месяцы с 0!
   const day = `${date.getDate()}`.padStart(2, '0');
   return `${year}-${month}-${day}`;
}

const submitError = ref(false);

async function handleGuestFormSubmit(formData: BookingFormData): Promise<void> {
   submitError.value = false;
   pending.value = true;
   serverErrors.value = [];

   if (!prices.value) return;
   const {checkIn, checkOut, childrens, adults, childrenAges} = listingBookingInfo.value
   const dto: BookingCreateDTO = {
      status: 'PENDING',
      isUserCreated: true,
      checkIn: formatDateToYMD(checkIn),
      checkOut: formatDateToYMD(checkOut),
      childrenAges,
      adults,
      childrens,
      ...formData,
      totalPrice: prices.value?.totalPrice ?? aleanBookingPacket.value?.totalPrice,
      prepay: listingSourceType.value === 'MANUAL' ? prices.value.prepay : 0,
      nightsCount: prices.value?.nightsCount ?? aleanBookingPacket.value?.nightsCount,
      listingId: mainListingData.value.id,
      roomId: mainListingData.value.sourceType === 'MANUAL' ? chosenRoomId.value : null,
      aleanRoomId: mainListingData.value.sourceType === 'ALEAN' ? chosenRoomId.value : null,
      userId: authUser.value?.id || null
   }
   if (aleanBookingPacket) {
      dto.aleanBookingPacket = aleanBookingPacket.value
   }
   console.log(dto)
   try {
      const {success, uuid} = await $fetch('/api/bookings/create', {
         method: 'POST',
         body: dto
      })
      step.value = 2;
      const defaultArgs: BookingFormData = {
         userName: authUser.value?.name || '',
         userSurname: authUser.value?.surname || '',
         userPhone: authUser.value?.phone || '',
         userEmail: authUser.value?.email || '',
         comment: '',
         transfer: false,
         transferComment: ''
      }
      bookingFormData.value = JSON.parse(JSON.stringify(defaultArgs))
   } catch (error) {
      submitError.value = true
      if (error && (error as H3Error).data) {
         serverErrors.value = [(error as H3Error).data.message];
      } else {
         console.log(error)
      }
   } finally {
      pending.value = false;
   }
}

const goBack = (): void => {
   listingBookingConfirmModal.value = false;
   setTimeout(() => step.value = 1, 150)
}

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


</script>

<template>
   <v-dialog v-model="listingBookingConfirmModal" :fullscreen="isMobileOrTablet" max-width="750px" scrollable>
      <v-card>
         <v-toolbar color="#F0F3F7">
            <v-btn
                :icon="mdiClose"
                @click="listingBookingConfirmModal = false"
            ></v-btn>
            <v-toolbar-title>Заявка на бронирование</v-toolbar-title>
         </v-toolbar>
         <v-window v-model="step" style="overflow-y: scroll">
            <v-window-item :value="1" style="overflow-y: scroll">
               <div class="booking" style="overflow-y: scroll">

                  <h3 class="mb-4">Информация о бронирование</h3>
                  <div class="booking__date">
                     <v-card class="booking__input bg-md3-surfaceVariant" color="surfaceVariant"
                             @click="openSetDateModal">
                        <span class="label">Даты проживания</span>
                        <div class="booking__input-body ">
                           <v-icon :icon="mdiCalendarMonthOutline" color="#333D46"></v-icon>
                           <span v-if="!dates.checkIn">Дата</span>
                           <span v-else>{{ beautifyDate(dates.checkIn) }} - {{ beautifyDate(dates.checkOut) }}</span>
                        </div>
                     </v-card>
                     <SetGuestSelector
                         v-model:peaple-count="peopleCount"
                         variant="listing"
                     />
                  </div>
                  <div class="room mb-4" v-if="chosenRoom && listingSourceType === 'MANUAL'">
                     <img :src="chosenRoom.photos[0].urlMin" v-if="chosenRoom.photos.length > 0" class="room__img"/>
                     <div class="room__info">
                        <div class="room__name">{{ chosenRoom.name }}</div>
                        <div class="room__places">{{ getWordWithProperEnding(chosenRoom.places, 'место') }}</div>
                        <div class="room__params mt-2">
                           <span>{{ getRoomString(chosenRoom.roomCount) }}</span>
                           <v-icon :icon="mdiCircleSmall"></v-icon>
                           <span>{{ chosenRoom.area }} м <sup>2</sup></span>
                        </div>
                     </div>
                  </div>
                  <div class="room mb-6" v-if="chosenRoom && listingSourceType === 'ALEAN'">
                     <img :src="chosenRoom.RoomImageList[0].Url" v-if="chosenRoom.RoomImageList.length > 0"
                          class="room__img"/>
                     <div class="room__info">
                        <div class="text-[18px]">{{ chosenRoom.RoomCategoryName }}</div>
                        <div class="room__params mt-2">
                           <span
                               v-if="chosenRoom.BaseSeatQuantity">{{ getWordWithProperEnding(parseInt(chosenRoom.BaseSeatQuantity), 'место') }}</span>
                           <v-icon :icon="mdiCircleSmall"></v-icon>
                           <span>{{ chosenRoom.RoomArea }} м <sup>2</sup></span>
                        </div>
                        <div class="flex flex-col gap-2" v-if="aleanBookingPacket">
                           <div class="text-[18px] font-bold text-gray-900 mt-4">
                              {{ aleanBookingPacket.totalPrice.toLocaleString('ru-RU') }} ₽
                           </div>
                           <span class="text-sm text-gray-500">
                           Цена за {{ formatDays(aleanBookingPacket.nightsCount) }}
                         </span>
                           <p class="text-sm text-gray-700">
                              {{ aleanBookingPacket.packetName }}
                           </p>
                           <p class="text-sm text-gray-700">
                              <strong class="mr-1">Вариант размещения:</strong>
                              {{ formatAccommodationString(aleanBookingPacket.placingName) }}
                           </p>
                        </div>
                     </div>
                  </div>
                  <div class="prices" v-if="prices && listingSourceType !== 'ALEAN'">
                     <div class="total">Итоговая сумма:</div>
                     <div class="price-block mt-4">
                        <span class="days">За {{ formatDays(prices.nightsCount) }}</span>
                        <span class="price" style="color: #2a2536;">{{ prices.totalPrice.toLocaleString() }} ₽</span>
                     </div>

                     <div class="price-block mt-4">
                        <span class="days">Предоплата
                           <v-icon :icon="mdiHelp" size="16px" v-tooltip:bottom="'Предоплата 20%.'"></v-icon>
                        </span>
                        <span class="price" style="color: #2a2536;">{{ prices.prepay.toLocaleString() }} ₽</span>
                     </div>
                     <div class="price-block">
                        <span class="days">При заселении
                               <v-icon :icon="mdiHelp" size="16px"
                                      v-tooltip:bottom="'Оплата принимаеться в наличном или безналичном формате.'"></v-icon>
                        </span>
                        <span class="price" style="color: #2a2536;">{{ prices.atCheckIn.toLocaleString() }} ₽</span>
                     </div>
                  </div>
                  <GuestForm
                      :pending="pending"
                      :submit-error="submitError"
                      :initial-data="bookingFormData"
                      :people-count="peopleCount"
                      :is-alean="listingSourceType === 'ALEAN'"
                      @submit="handleGuestFormSubmit"
                  />
               </div>
            </v-window-item>
            <v-window-item :value="2">
               <v-sheet
                   max-width="600"
                   rounded="lg"
                   width="100%"
                   style="padding: 16px; text-align: center; margin: 0 auto;"
               >
                  <v-icon
                      class="mb-5"
                      color="success"
                      :icon="mdiCheckCircle"
                      size="112"
                  ></v-icon>
                  <h2 class="text-h5 mb-4">Заявка успешно отправлена</h2>
                  <p class="mb-6 text-medium-emphasis text-body-2">
                     Дождитесь пока вам перезвонит владелец жилья, чтобы уточнить данные.
                  </p>
                  <v-btn @click="goBack">Вернуться назад</v-btn>
               </v-sheet>
            </v-window-item>
         </v-window>

      </v-card>
   </v-dialog>
</template>

<style scoped lang="scss">

.prices {
   max-width: 320px;
   margin-bottom: 32px;

   .total {
      color: #2a2536;
      font-size: 16px;
      font-weight: 500;
      line-height: 24px;
      margin-bottom: 8px;
   }

   .price {
      font-weight: 500;
   }

   .days {
      color: #6a6d81;
      line-height: 24px;
   }

   .price-block {
      color: #6a6d81;
      margin-bottom: 8px;
      display: flex;
      justify-content: space-between;
   }
}


.room {
   display: flex;
   gap: 16px;

   &__img {
      height: 100px;
      width: 100px;
      object-fit: cover;
      border-radius: 16px;
   }

   &__name {
      font-weight: bold;
      margin-bottom: 8px;
   }
}

.booking {

   @media screen and (max-width: 670px) {
      &__main-info {
         display: block !important;
      }
   }

   padding: 24px;

   &__date {
      display: flex;
      gap: 16px;
      margin-bottom: 24px;
   }

   @media screen and (max-width: 480px) {
      &__date {
         flex-direction: column;
      }

   }

   &__input {
      width: 100%;
      background: #F1F3F9;
      border-radius: 8px;
      box-shadow: none !important;
      padding: 1px 12px 8px 12px;
      color: #333D46;

      .label {
         font-size: 12px;
      }

      &-body {
         display: flex;
         font-size: 14px;
         gap: 8px;
         //margin-top: 4px;
      }
   }

   &__main-info {
      margin-top: 16px;
      margin-bottom: 8px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
   }

   &__btn {
      display: flex;
      justify-content: center;
   }
}

.amount {
   display: flex;
   justify-content: space-between;
   align-items: center;
   margin-bottom: 16px;
   // background: #FFFFFF;
   &__info {
      & > * {
         display: block;
      }
   }

   &__range {
      display: flex;
      gap: 8px;
      align-items: center;
   }

}

</style>