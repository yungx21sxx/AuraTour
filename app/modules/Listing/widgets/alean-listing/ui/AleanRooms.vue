<script setup lang="ts">
      import { useListingPageContext } from '~/modules/Listing/features/listing-session';
  import AleanRoomItem from '~/modules/Listing/widgets/alean-listing/ui/AleanRoomItem.vue';
  import AleanTourSearchForm from '~/modules/Listing/widgets/alean-listing/ui/AleanTourSearchForm.vue';
  import AleanAvailabilityCheckModal from '~/modules/Listing/widgets/listing-booking/ui/AleanAvailabilityCheckModal.vue';
  import VTitle from '~/common/ui/base/VTitle.vue';

  const { document, stay, quote, openDatePicker, availability } = useListingPageContext();
  const aleanListing = computed(() =>
    document.value?.source === 'ALEAN' ? document.value.listing : null,
  );
  const stayRooms = computed(() =>
    quote.value?.source === 'ALEAN' && quote.value.mode === 'stay' ? quote.value.rooms : [],
  );
  const tourRooms = computed(() =>
    quote.value?.source === 'ALEAN' && quote.value.mode === 'tour' ? quote.value.rooms : [],
  );
  const tourDepartCityName = computed(() =>
    quote.value?.source === 'ALEAN' && quote.value.mode === 'tour'
      ? quote.value.departCityName
      : null,
  );
  const hasOffers = computed(() => quote.value?.source === 'ALEAN' && quote.value.hasOffers);
  const isTourMode = computed(() => availability.mode.value === 'tour');
  const hasBookingDates = computed(() => Boolean(stay.value.checkIn && stay.value.checkOut));
  const isAvailabilityLoading = availability.isLoading;
  const hasAvailabilityResolved = availability.hasResolved;
  const hasAvailabilityError = availability.hasError;
  const stayHasOffers = availability.stayHasOffers;
  const availabilityCheckModal = ref(false);
  const showChooseDatesAlert = computed(() => !hasBookingDates.value);
  const showAvailabilityLoading = computed(
    () => hasBookingDates.value && isAvailabilityLoading.value,
  );
  const showAvailabilityFallback = computed(
    () =>
      hasBookingDates.value &&
      !isTourMode.value &&
      hasAvailabilityResolved.value &&
      (hasAvailabilityError.value || !hasOffers.value),
  );
  const showTourSearchForm = computed(
    () => Boolean(aleanListing.value?.CID) && (stayHasOffers.value || isTourMode.value),
  );
  // Пока тур грузится и quote ещё пустой — номера из каталога, чтобы список не пропадал.
  const visibleTourRooms = computed(() => {
    if (tourRooms.value.length) {
      return tourRooms.value;
    }

    if (!isTourMode.value || stayRooms.value.length || !aleanListing.value) {
      return [];
    }

    if (!showAvailabilityLoading.value && hasAvailabilityResolved.value) {
      return [];
    }

    return aleanListing.value.RoomCategoryList.map((room) => ({
      key: room.RoomCategoryCID || String(room.id),
      room,
      packages: [],
    }));
  });
</script>

<template>
  <div v-if="aleanListing && aleanListing.RoomCategoryList?.length" class="rooms">
    <VTitle align="left" title="Номера и цены" />
    <UAlert v-if="showChooseDatesAlert" title="Выберите даты проживания" description="Чтобы посмотреть доступность и цены номеров" class="mb-4" variant="subtle">
      <template #actions>
        <UButton color="primary" class="w-full shrink-0 sm:w-auto" @click="openDatePicker()">
          Выбрать даты
        </UButton>
      </template>
    </UAlert>
    <div
      v-else-if="showAvailabilityFallback"
      class="mb-6 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-4 rounded-2xl bg-[#f5f4fb] p-5 sm:gap-x-4 sm:p-6 lg:grid-cols-[auto_minmax(0,1fr)_auto] lg:items-center lg:gap-x-6"
    >
      <div
        class="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-100 text-primary-700 sm:h-12 sm:w-12"
        aria-hidden="true"
      >
        <UIcon name="i-lucide-calendar-search" class="size-6" />
      </div>
      <div role="status">
        <h3 class="m-0 text-lg font-semibold leading-6 text-slate-900">
          Уточним наличие номеров для вас
        </h3>
        <p class="mb-0 mt-2 max-w-2xl text-sm leading-6 text-slate-600">
          Оставьте заявку: менеджер проверит доступность на ваши даты и свяжется с вами, чтобы
          предложить варианты и уточнить цены.
        </p>
      </div>
      <UButton
        color="primary"
        class="col-span-2 h-12 rounded-xl px-5 text-sm font-semibold sm:col-span-1 sm:col-start-2 sm:justify-self-start lg:col-start-3 lg:row-start-1"
        @click="availabilityCheckModal = true"
      >
        Отправить заявку
        <template #trailing>
          <UIcon name="i-lucide-arrow-right" class="size-5" />
        </template>
      </UButton>
    </div>
    <AleanAvailabilityCheckModal v-model="availabilityCheckModal" />
    <div
      v-if="aleanListing.SpecialRequirements"
      class="mb-6"
      v-html="aleanListing.SpecialRequirements"
    />
    <AleanTourSearchForm
      v-if="showTourSearchForm && aleanListing.CID"
      :hotel-cid="aleanListing.CID"
    />
    <div class="rooms__wrapper">
      <div class="room-panels space-y-2">
        <AleanRoomItem v-for="room of stayRooms" :key="room.id" :room="room" />
        <AleanRoomItem
          v-for="item of visibleTourRooms"
          :key="item.key"
          :room="item.room"
          :tour-room-key="item.key"
          :tour-packages="item.packages"
          :depart-city-name="tourDepartCityName"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  @media screen and (max-width: 640px) {
    .room {
      &__main {
        grid-template-columns: 1fr !important;
      }
    }

    /* .wrapper даёт 16px — тянем аккордеоны к краям экрана */
    .rooms__wrapper {
      margin-left: -16px;
      margin-right: -16px;
      width: calc(100% + 32px);
    }

    .room-panels > *:not(:first-child) {
      border-top: 1px solid rgba(106, 109, 117, 0.2);
    }
  }

  .room-panels {
    > * {
      border-radius: 0;
    }

    > *:first-child {
      border-top-left-radius: 16px;
      border-top-right-radius: 16px;
    }

    > *:last-child {
      border-bottom-left-radius: 16px;
      border-bottom-right-radius: 16px;
    }

    > *:only-child {
      border-radius: 16px;
    }
  }

  .rooms {
    padding: 0 !important;
  }

  .chip {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    border-radius: 999px;
    color: #626262;
    background: #f1f3f9;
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
    }
    &__main {
      display: grid;
      grid-template-columns: 250px 1fr;
      gap: 16px;
    }
    &__title {
      margin-bottom: 16px;
    }

    &__carousel {
      height: 200px;
      border-radius: 12px;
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
        content: '·';
        display: flex;
        height: 14px;
        font-size: 20px;
        justify-content: center;
        left: -14px;
        width: 14px;
      }
    }
  }

  .order {
    display: flex;
    margin-top: 16px;
    justify-content: space-between;
    align-items: center;
    .price {
      font-weight: bold;
      font-size: 20px;
    }
  }
</style>
