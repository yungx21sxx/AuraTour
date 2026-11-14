<script setup lang="ts">
  import { mdiBedOutline, mdiCheckCircleOutline } from '@mdi/js';
  import { storeToRefs } from 'pinia';
  import GuestForm from '~/common/ui/booking/GuestForm.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import {
    useHotelCheckoutStore,
    watchCheckoutInput,
  } from '~/modules/Listing/features/booking-checkout';
  import BookingItemSummaryCard from '~/modules/Listing/features/booking-checkout/ui/BookingItemSummaryCard.vue';
  import BookingTripDetailsCard from '~/modules/Listing/features/booking-checkout/ui/BookingTripDetailsCard.vue';
  import BookingCheckoutLayout from '~/modules/Listing/widgets/booking/shared/BookingCheckoutLayout.vue';

  const route = useRoute();
  const hotelCheckoutStore = useHotelCheckoutStore();
  const {
    hotelData,
    hotelError,
    bookingDates,
    peopleCount,
    dateModalOpen,
    offersLoading,
    offersError,
    calculation,
    selectedOfferKey,
    submitPending,
    submitError,
    submitSuccess,
    selectedRoom,
    selectedOffer,
    selectedRoomPhoto,
    backLink,
  } = storeToRefs(hotelCheckoutStore);

  await hotelCheckoutStore.initialize(route.query);
  await hotelCheckoutStore.loadOffers();

  watchCheckoutInput([bookingDates, peopleCount], () => {
    void hotelCheckoutStore.loadOffers().then(() => hotelCheckoutStore.syncRouteQuery());
  });

  watch(selectedOfferKey, (offerKey, previousOfferKey) => {
    if (!offerKey || offerKey === previousOfferKey) {
      return;
    }

    const offer = calculation.value?.offers.find((item) => item.offerKey === offerKey);
    if (offer) {
      hotelCheckoutStore.rememberOffer(offer.packetId, offer.roomPlacingId);
    }

    void hotelCheckoutStore.syncRouteQuery();
  });
</script>

<template>
  <div class="border-0 border-b-[1px] border-solid border-[#E5E5E5]">
    <div v-if="hotelError" class="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <v-alert
        type="error"
        variant="tonal"
        rounded="xl"
        text="Не удалось загрузить данные отеля для бронирования."
      />
    </div>

    <BookingCheckoutLayout
      v-else-if="hotelData"
      page-label="Страница бронирования отеля"
      :page-title="hotelData.HotelName"
      :back-link="backLink"
      back-button-text="Вернуться к отелю"
      :submit-success="submitSuccess"
      success-title="Заявка успешно отправлена"
      success-text="Мы отправили запрос по актуальному тарифу. Менеджер свяжется с вами для подтверждения."
      success-button-text="Вернуться к отелю"
    >
      <template #summary>
        <BookingItemSummaryCard
          :title="selectedRoom?.RoomCategoryName || selectedRoom?.RoomCategoryShortName || 'Номер'"
          :address="hotelData.address"
          :image-url="selectedRoomPhoto"
          :fallback-icon="mdiBedOutline"
        />
      </template>

      <template #trip-params>
        <BookingTripDetailsCard
          :booking-dates="bookingDates"
          :people-count="peopleCount"
          @open-date-modal="dateModalOpen = true"
          @update:people-count="peopleCount = $event"
        />
      </template>

      <template #form>
        <GuestForm
          :pending="submitPending"
          :submit-error="submitError"
          :people-count="peopleCount"
          :is-alean="true"
          @submit="hotelCheckoutStore.submitBooking"
        />
      </template>

      <template #sidebar>
        <div class="lg:sticky lg:top-20">
          <div>
            <div class="mb-4 flex items-center gap-3">
              <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50">
                <v-icon :icon="mdiCheckCircleOutline" class="text-sky-600" />
              </div>
              <div>
                <div class="text-lg font-semibold text-slate-900">Актуальные тарифы</div>
                <div class="text-sm text-slate-500">Запрашиваются с Alean повторно на странице</div>
              </div>
            </div>

            <v-progress-linear v-if="offersLoading" indeterminate color="primary" rounded />

            <v-alert
              v-else-if="offersError"
              type="warning"
              variant="outlined"
              rounded="xl"
              :text="offersError"
            />

            <div v-else-if="calculation?.offers.length" class="space-y-3">
              <v-radio-group v-model="selectedOfferKey" color="primary" hide-details>
                <div
                  v-for="offer in calculation.offers"
                  :key="offer.offerKey"
                  class="rounded-2xl border border-slate-200 p-4 transition-colors"
                  :class="
                    selectedOfferKey === offer.offerKey ? 'border-primary bg-slate-50' : 'bg-white'
                  "
                >
                  <div class="flex items-start gap-2">
                    <v-radio :value="offer.offerKey" class="mt-1 !flex-none" density="compact" />
                    <div class="min-w-0 flex-1">
                      <div class="text-lg font-semibold text-slate-900">
                        {{ offer.totalPrice.toLocaleString('ru-RU') }} ₽
                      </div>
                      <div class="mt-1 text-sm text-slate-500">{{ offer.packetName }}</div>
                      <div class="mt-1 text-sm text-slate-700">{{ offer.placingName }}</div>
                      <div class="mt-2 text-sm text-slate-500">
                        За {{ offer.nightsCount }} ночей,
                        {{ offer.dailyPrice.toLocaleString('ru-RU') }} ₽ за ночь
                      </div>
                    </div>
                  </div>
                </div>
              </v-radio-group>

              <v-divider class="my-2" />

              <div v-if="selectedOffer" class="flex items-center justify-between">
                <span class="text-base font-semibold text-slate-900">Выбранный тариф</span>
                <span class="text-xl font-semibold text-slate-900">
                  {{ selectedOffer.totalPrice.toLocaleString('ru-RU') }} ₽
                </span>
              </div>
            </div>

            <v-alert
              v-else-if="calculation && calculation.offers.length === 0"
              variant="outlined"
              type="warning"
              color="primary"
              rounded="xl"
              text="На выбранные даты и состав гостей вариантов размещения нет."
            />

            <div v-else class="text-sm text-slate-500">
              Выберите даты и количество гостей, чтобы получить доступные варианты размещения.
            </div>
          </div>
        </div>
      </template>
    </BookingCheckoutLayout>

    <BookingSetDateModal
      v-model="dateModalOpen"
      :date-from="bookingDates.checkIn"
      :date-to="bookingDates.checkOut"
      @save="hotelCheckoutStore.handleDateSave"
    />
  </div>
</template>
