<script setup lang="ts">
    import { computed, ref } from 'vue';
    import UserSearchDialog from '~/common/ui/booking/admin/UserSearchDialog.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import BookingItemSummaryCard from '~/modules/Listing/features/booking-checkout/ui/BookingItemSummaryCard.vue';
  import BookingTripDetailsCard from '~/modules/Listing/features/booking-checkout/ui/BookingTripDetailsCard.vue';
  import { ADMIN_BOOKING_STATUS_OPTIONS } from '~/modules/Admin/Booking/model/adminBookingEditModal';
  import BookingErrorAlert from '~/modules/Admin/BookingCRUD/components/BookingErrorAlert.vue';
  import BookingGuestSection from '~/modules/Admin/BookingCRUD/components/BookingGuestSection.vue';
  import BookingListingSearch from '~/modules/Admin/BookingCRUD/components/BookingListingSearch.vue';
  import BookingPricePanel from '~/modules/Admin/BookingCRUD/components/BookingPricePanel.vue';
  import BookingRoomSelect from '~/modules/Admin/BookingCRUD/components/BookingRoomSelect.vue';
  import { useBookingCrud } from '~/modules/Admin/BookingCRUD/composables/useBookingCrud';

  const props = defineProps<{
    mode: 'create' | 'edit';
    bookingId?: number | null;
  }>();

  const userSearchOpen = ref(false);
  const {
    pageLoading,
    pageError,
    listingLoading,
    listingError,
    isEdit,
    isAlean,
    hasRooms,
    objectTitle,
    objectAddress,
    pageTitle,
    bookingDates,
    peopleCount,
    dateModalOpen,
    rooms,
    roomId,
    selectedRoom,
    summaryImage,
    calculation,
    selectedOfferKey,
    offerMissing,
    offersLoading,
    offersError,
    priceLoading,
    priceError,
    calculatedPrice,
    customTotal,
    customPrepay,
    manualPacketName,
    manualPlacingName,
    effectiveTotal,
    effectivePrepay,
    effectiveDaily,
    stayNights,
    guestForm,
    chosenUserLabel,
    submitPending,
    submitError,
    submitSuccess,
    formatAccommodation,
    selectListing,
    clearListing,
    handleDateSave,
    onTotalInput,
    onPrepayInput,
    resetCustomPrices,
    applyUser,
    submitBooking,
    listingReady,
  } = useBookingCrud(
    () => props.mode,
    () => props.bookingId ?? null,
  );

  const offers = computed(() => calculation.value?.offers ?? []);
  const headerTitle = computed(() => (listingReady.value ? pageTitle.value : 'Новая бронь'));
  const headerLead = computed(() => {
    if (!listingReady.value) {
      return 'Найдите объект по названию. Затем укажите даты, номер и гостя.';
    }

    return isEdit.value ? 'Измените даты, гостя или стоимость.' : 'Укажите даты, номер и гостя.';
  });

  useHead(() => ({
    title: isEdit.value ? pageTitle.value : 'Новая бронь',
  }));
</script>

<template>
  <div v-if="pageLoading" class="flex justify-center py-16">
    <div
      class="size-8 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700"
      role="status"
      aria-label="Загрузка"
    />
  </div>

  <BookingErrorAlert v-else-if="pageError" class="mt-6" :message="pageError" />

  <div v-else class="booking-desk">
    <header class="booking-desk__head">
      <UButton class="booking-desk__back" variant="ghost" color="primary" to="/admin/bookings">
        <template #leading>
          <UIcon name="i-lucide-arrow-left" class="size-6" />
        </template>
        К списку броней
      </UButton>
      <div class="booking-desk__identity">
        <span class="booking-desk__mark" aria-hidden="true">
          <UIcon name="i-lucide-clipboard-clock" class="size-6" />
        </span>
        <div class="booking-desk__titles">
          <h1 class="booking-desk__title">{{ headerTitle }}</h1>
          <p class="booking-desk__lead">{{ headerLead }}</p>
        </div>
        <UFormField
          v-if="listingReady && !submitSuccess"
          label="Статус"
          class="booking-desk__status"
        >
          <USelect
            v-model="guestForm.status"
            class="w-full"
            :items="
              ADMIN_BOOKING_STATUS_OPTIONS.map((option) => ({
                label: option.text,
                value: option.value,
              }))
            "
            value-key="value"
            label-key="label"
          />
        </UFormField>
        <UButton
          v-if="listingReady && !isEdit && !submitSuccess"
          type="button"
          variant="ghost"
          color="primary"
          @click="clearListing"
        >
          Другой объект
        </UButton>
      </div>
    </header>

    <section v-if="submitSuccess" class="booking-sheet booking-desk__done">
      <h2>{{ isEdit ? 'Изменения сохранены' : 'Бронь создана' }}</h2>
      <p>
        {{ isEdit ? 'Данные бронирования обновлены.' : 'Бронь сохранена и появится в списке.' }}
      </p>
      <UButton color="primary" variant="solid" to="/admin/bookings">К списку броней</UButton>
    </section>

    <section v-else-if="!listingReady" class="booking-sheet">
      <BookingListingSearch @select="selectListing" />
      <div v-if="listingLoading" class="mt-4 h-1 w-full animate-pulse rounded bg-primary-200" />
      <BookingErrorAlert v-if="listingError" class="mt-4" :message="listingError" />
    </section>

    <div v-else class="booking-desk__grid">
      <div class="booking-desk__main">
        <section class="booking-sheet booking-desk__stay">
          <BookingItemSummaryCard
            compact
            :title="selectedRoom?.name || objectTitle"
            :address="objectAddress"
            :image-url="summaryImage"
            fallback-icon="i-lucide-bed"
          />
          <BookingTripDetailsCard
            compact
            :booking-dates="bookingDates"
            :people-count="peopleCount"
            @open-date-modal="dateModalOpen = true"
            @update:people-count="peopleCount = $event"
          />
        </section>

        <section class="booking-sheet booking-desk__stay">
          <BookingRoomSelect v-if="hasRooms" v-model="roomId" :rooms="rooms" />
          <BookingGuestSection
            v-model:form="guestForm"
            :is-alean="isAlean"
            :pending="submitPending"
            :chosen-user-label="chosenUserLabel"
            :is-edit="isEdit"
            @find-user="userSearchOpen = true"
            @submit="submitBooking"
          />
          <BookingErrorAlert v-if="submitError" :message="submitError" />
        </section>
      </div>

      <aside class="booking-desk__side">
        <BookingPricePanel
          v-model:selected-offer-key="selectedOfferKey"
          v-model:manual-packet-name="manualPacketName"
          v-model:manual-placing-name="manualPlacingName"
          :is-alean="isAlean"
          :offers="offers"
          :offers-loading="offersLoading"
          :offers-error="offersError"
          :offer-missing="offerMissing"
          :price-loading="priceLoading"
          :price-error="priceError"
          :calculated-price="calculatedPrice"
          :custom-total="customTotal"
          :custom-prepay="customPrepay"
          :effective-total="effectiveTotal"
          :effective-prepay="effectivePrepay"
          :effective-daily="effectiveDaily"
          :stay-nights="stayNights"
          :has-room-choice="hasRooms"
          :room-selected="Boolean(roomId)"
          :dates-ready="Boolean(bookingDates.checkIn && bookingDates.checkOut)"
          :format-accommodation="formatAccommodation"
          @total-input="onTotalInput"
          @prepay-input="onPrepayInput"
          @reset-prices="resetCustomPrices"
        />
      </aside>
    </div>
  </div>

  <BookingSetDateModal
    v-model="dateModalOpen"
    :date-from="bookingDates.checkIn"
    :date-to="bookingDates.checkOut"
    @save="handleDateSave"
  />
  <UserSearchDialog v-model:is-open="userSearchOpen" @on-user-select="applyUser" />
</template>

<style scoped lang="scss">
  .booking-desk__back {
    margin: 0 0 10px -8px;
  }

  .booking-desk__identity {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 16px;
  }

  .booking-desk__mark {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border-radius: 16px;
    background: var(--primary-100);
    color: var(--primary-700);
  }

  .booking-desk__titles {
    min-width: 0;
    flex: 1 1 220px;
  }

  .booking-desk__title {
    margin: 0;
    font-size: 24px;
    font-weight: 600;
    line-height: 1.2;
    letter-spacing: -0.02em;
    color: #1b1b21;
  }

  .booking-desk__lead {
    margin: 4px 0 0;
    max-width: 62ch;
    font-size: 14px;
    line-height: 1.5;
    color: #1b1b21;
  }

  .booking-desk__status {
    flex: 0 1 220px;
    min-width: min(100%, 180px);
    max-width: 240px;
  }

  .booking-sheet {
    margin-top: 20px;
    border: 1px solid var(--neutral-300);
    border-radius: 16px;
    padding: 16px 18px 18px;
    background: #ffffff;
  }

  .booking-desk__grid {
    display: grid;
    gap: 16px;
    margin-top: 20px;
  }

  .booking-desk__main,
  .booking-desk__stay {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
  }

  .booking-desk__grid .booking-sheet {
    margin-top: 0;
  }

  .booking-desk__done h2 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    line-height: 1.3;
    color: #1b1b21;
  }

  .booking-desk__done p {
    margin: 8px 0 16px;
    font-size: 14px;
    line-height: 1.5;
    color: #1b1b21;
  }

  @media (min-width: 640px) {
    .booking-desk__title {
      font-size: 30px;
    }
  }

  @media (min-width: 1024px) {
    .booking-desk__grid {
      grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
      align-items: start;
      gap: 20px;
    }

    .booking-desk__side {
      position: sticky;
      top: 16px;
    }
  }
</style>
