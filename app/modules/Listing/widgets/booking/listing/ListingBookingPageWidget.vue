<script setup lang="ts">
  import { mdiBedOutline, mdiCashCheck } from '@mdi/js';
  import { storeToRefs } from 'pinia';
  import GuestForm from '~/common/ui/booking/GuestForm.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import { useListingCheckoutStore } from '~/modules/Listing/entities/booking/model/useListingCheckoutStore';
  import BookingItemSummaryCard from '~/modules/Listing/features/booking-checkout/ui/BookingItemSummaryCard.vue';
  import BookingTripDetailsCard from '~/modules/Listing/features/booking-checkout/ui/BookingTripDetailsCard.vue';
  import BookingCheckoutLayout from '~/modules/Listing/widgets/booking/shared/BookingCheckoutLayout.vue';

  const route = useRoute();
  const listingCheckoutStore = useListingCheckoutStore();
  const {
    roomId,
    listingData,
    listingError,
    bookingDates,
    peopleCount,
    dateModalOpen,
    submitPending,
    submitError,
    priceLoading,
    priceError,
    priceResult,
    submitSuccess,
    selectedRoom,
    backLink,
  } = storeToRefs(listingCheckoutStore);

  const selectedRoomPhoto = computed(() => {
    const photo = [...(selectedRoom.value?.photos ?? [])].sort((a, b) => a.index - b.index)[0];
    return photo?.urlMin || photo?.urlFull || null;
  });

  await listingCheckoutStore.initialize(route.query);
  await listingCheckoutStore.loadPrice();

  watch(
    [bookingDates, peopleCount],
    async () => {
      await listingCheckoutStore.syncRouteQuery();
      await listingCheckoutStore.loadPrice();
    },
    {
      deep: true,
    },
  );

  watch(roomId, async () => {
    await listingCheckoutStore.syncRouteQuery();
    await listingCheckoutStore.loadPrice();
  });
</script>

<template>
  <div>
    <div v-if="listingError" class="mx-auto max-w-6xl px-4 py-6 md:px-6">
      <v-alert
        type="error"
        variant="tonal"
        rounded="xl"
        text="Не удалось загрузить данные объекта для бронирования."
      />
    </div>

    <BookingCheckoutLayout
      v-else-if="listingData"
      page-label="Страница оформления брони"
      :page-title="listingData.title"
      :back-link="backLink"
      back-button-text="Вернуться к объекту"
      :submit-success="submitSuccess"
      success-title="Заявка успешно отправлена"
      success-text="Мы передали заявку менеджеру. С вами свяжутся для подтверждения деталей бронирования."
      success-button-text="Вернуться к объекту"
    >
      <template #summary>
        <BookingItemSummaryCard
          v-if="listingData.isHotelType"
          :title="selectedRoom?.name || 'Номер не выбран'"
          :address="listingData.address"
          :image-url="selectedRoomPhoto"
          :image-alt="selectedRoom?.name"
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
          @submit="listingCheckoutStore.submitBooking"
        />
      </template>

      <template #sidebar>
        <div
          class="rounded-3xl border border-slate-200 bg-md3-surface shadow-sm lg:sticky lg:top-20"
        >
          <div class="p-5">
            <div class="mb-4 flex items-center gap-3">
              <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50">
                <v-icon :icon="mdiCashCheck" class="text-emerald-600" />
              </div>
              <div>
                <div class="text-lg font-semibold text-slate-900">Расчет стоимости</div>
                <div class="text-sm text-slate-500">Цена рассчитывается на сервере</div>
              </div>
            </div>

            <v-progress-linear v-if="priceLoading" indeterminate color="primary" rounded />

            <v-alert
              v-else-if="priceError"
              type="warning"
              variant="tonal"
              rounded="xl"
              :text="priceError"
            />

            <div v-else-if="priceResult" class="space-y-3">
              <div class="flex items-center justify-between text-sm">
                <span class="text-slate-500">За период</span>
                <span class="font-medium text-slate-900"
                  >{{ priceResult.price.nightsCount }} ночей</span
                >
              </div>
              <div class="flex items-center justify-between text-sm">
                <span class="text-slate-500">Средняя цена за ночь</span>
                <span class="font-medium text-slate-900">
                  {{ priceResult.price.dailyPrice.toLocaleString('ru-RU') }} ₽
                </span>
              </div>
              <div class="flex items-center justify-between text-sm">
                <span class="text-slate-500">Предоплата</span>
                <span class="font-medium text-slate-900">
                  {{ priceResult.price.prepay.toLocaleString('ru-RU') }} ₽
                </span>
              </div>
              <div class="flex items-center justify-between text-sm">
                <span class="text-slate-500">При заселении</span>
                <span class="font-medium text-slate-900">
                  {{ priceResult.price.atCheckIn.toLocaleString('ru-RU') }} ₽
                </span>
              </div>

              <v-divider class="my-2" />

              <div class="flex items-center justify-between">
                <span class="text-base font-semibold text-slate-900">Итого</span>
                <span class="text-xl md:text-2xl font-semibold text-slate-900">
                  {{ priceResult.price.totalPrice.toLocaleString('ru-RU') }} ₽
                </span>
              </div>
            </div>

            <div v-else class="text-sm text-slate-500">
              Выберите даты и количество гостей, чтобы получить актуальную стоимость.
            </div>
          </div>
        </div>
      </template>
    </BookingCheckoutLayout>

    <BookingSetDateModal
      v-model="dateModalOpen"
      :date-from="bookingDates.checkIn"
      :date-to="bookingDates.checkOut"
      @save="listingCheckoutStore.handleDateSave"
    />
  </div>
</template>
