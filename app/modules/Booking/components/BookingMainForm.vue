<script setup lang="ts">
  import type { IHotelSearchItem } from '#shared/types/response/search.response';
  import {
    mdiAccountOutline,
    mdiArrowRightCircleOutline,
    mdiCalendarMonthOutline,
    mdiMagnify,
  } from '@mdi/js';
  import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import { useBookingSearchFields } from '~/common/ui/booking/useBookingSearchFields';
  import BookingSearchLocationModal from '~/modules/Booking/components/BookingSearchLocationModal.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import UniversalBookingModal from '~/modules/Booking/components/UniversalBookingModal.vue';
  import { BookingService } from '~/common/services/BookingService';
  import type { IListingTypeSearchItem } from '~/modules/Booking/types/response.types';

  const {
    bookingData,
    dates,
    selectedLocation,
    searchCities,
    searchListingTypes,
    beautifyDate,
    handleCitySelect,
    handleDateSave,
  } = useBookingSearchFields();

  const { isMobileOrTablet } = useDevice();

  const bookingService = new BookingService();

  const emit = defineEmits(['submit']);

  const dateInputError = ref(false);
  const isLocationModalOpen = ref(false);
  const isDateModalOpen = ref(false);
  const isUniversalModalOpen = ref(false);
  const universalStartStep = ref<'location' | 'dates' | 'guests'>('location');
  const universalSingleStep = ref(false);

  function openLocationModal() {
    if (isMobileOrTablet) {
      universalStartStep.value = 'location';
      universalSingleStep.value = false;
      isUniversalModalOpen.value = true;
    } else {
      isLocationModalOpen.value = true;
    }
  }

  function openDateModal() {
    if (isMobileOrTablet) {
      universalStartStep.value = 'dates';
      universalSingleStep.value = true;
      isUniversalModalOpen.value = true;
    } else {
      isDateModalOpen.value = true;
    }
  }

  async function onSubmit() {
    emit('submit');
    await bookingService.goToCatalog();
  }

  function handleListingTypeSelect(listingType: IListingTypeSearchItem) {
    bookingData.setSelectedListingType(listingType);
  }

  function handleHotelSelect(hotel: IHotelSearchItem) {
    bookingData.setSelectedHotel(hotel);
  }

  function openGuestsUniversal() {
    if (isMobileOrTablet) {
      universalStartStep.value = 'guests';
      universalSingleStep.value = true;
      isUniversalModalOpen.value = true;
    }
  }

  function handleUniversalClose() {
    isUniversalModalOpen.value = false;
  }
</script>

<template>
  <div class="bg-md3-surface rounded-2xl text-md3-onSurface">
    <div
      class="relative grid grid-cols-[270px_1fr_0.7fr_170px] items-center rounded-2xl pr-4 booking"
    >
      <v-card
        color="surface"
        class="bg-transparent pl-4 w-full h-[65px] text-md3-onSurface rounded-none shadow-none booking__input booking__input_first"
        :ripple="{ class: 'ripple-color' }"
        @click="openLocationModal"
      >
        <v-icon :icon="mdiMagnify" />
        <span v-if="!selectedLocation">Город или отель</span>
        <div v-else class="flex flex-col gap-0.5">
          <span class="font-medium text-sm">{{ selectedLocation }}</span>
        </div>
      </v-card>
      <div
        :class="[
          'flex w-full booking__date',
          {
            booking__date_error: dateInputError,
          },
        ]"
      >
        <v-card
          color="surface"
          class="bg-transparent pl-4 w-full flex gap-2 items-center h-[65px] text-md3-onSurface rounded-none shadow-none booking__input"
          :ripple="{ class: 'ripple-color' }"
          @click="openDateModal"
        >
          <v-icon :icon="mdiCalendarMonthOutline" />
          <span v-if="!dates.from">Заезд</span>
          <span v-else>{{ beautifyDate(dates.from) }}</span>
        </v-card>
        <v-card
          color="surface"
          class="bg-transparent pl-4 w-full flex gap-2 items-center h-[65px] text-md3-onSurface rounded-none shadow-none booking__input"
          :ripple="{ class: 'ripple-color' }"
          @click="openDateModal"
        >
          <v-icon :icon="mdiCalendarMonthOutline" />
          <span v-if="!dates.to">Выезд</span>
          <span v-else>{{ beautifyDate(dates.to) }}</span>
        </v-card>
      </div>

      <SetGuestSelector
        v-model:peaple-count="bookingData.peopleCount"
        :use-external-on-mobile="true"
        @open-external="openGuestsUniversal"
      >
        <template #activator="{ activatorProps, describedGroup }">
          <v-card
            color="surface"
            class="bg-transparent pl-4 w-full flex gap-2 items-center h-[65px] text-md3-onSurface rounded-none shadow-none booking__input"
            :ripple="{ class: 'ripple-color' }"
            v-bind="activatorProps"
          >
            <v-icon :icon="mdiAccountOutline" />
            <span>{{ describedGroup }}</span>
          </v-card>
        </template>
      </SetGuestSelector>

      <div class="booking__submit">
        <v-btn
          :append-icon="mdiArrowRightCircleOutline"
          width="100%"
          class="btn-primary"
          @click="onSubmit"
        >
          Найти жилье
        </v-btn>
      </div>
    </div>
  </div>

  <!-- Модальные окна -->
  <UniversalBookingModal
    v-model="isUniversalModalOpen"
    v-model:peaple-count="bookingData.peopleCount"
    :cities="searchCities"
    :listing-types="searchListingTypes"
    :date-from="dates.from"
    :date-to="dates.to"
    :start-step="universalStartStep"
    :single-step="universalSingleStep"
    :submit="onSubmit"
    @select-city="handleCitySelect"
    @select-listing-type="handleListingTypeSelect"
    @select-hotel="handleHotelSelect"
    @save-dates="handleDateSave"
    @close="handleUniversalClose"
  />

  <BookingSearchLocationModal
    v-model="isLocationModalOpen"
    :cities="searchCities"
    :listing-types="searchListingTypes"
    @select-city="handleCitySelect"
    @select-listing-type="handleListingTypeSelect"
    @select-hotel="handleHotelSelect"
  />

  <BookingSetDateModal
    v-model="isDateModalOpen"
    :date-from="dates.from"
    :date-to="dates.to"
    @save="handleDateSave"
  />
</template>

<style scoped lang="scss">
  /* Стили для элементов, которые сложно реализовать через Tailwind */
  .amount {
    @apply flex justify-between items-center mb-4 bg-white;

    &__info > * {
      @apply block;
    }

    &__range {
      @apply flex gap-2 items-center;
    }
  }

  .booking {
    &__input {
      width: 100%;
      display: flex;
      gap: 8px;
      align-items: center;
      height: 70px;
      padding-left: 24px;
    }
    @media screen and (max-width: 890px) {
      @apply grid-cols-[0.7fr_1fr_1fr_140px];

      .location-region {
        @apply hidden;
      }
    }

    @media screen and (max-width: 750px) {
      @apply block pr-0;

      .booking__input::before {
        background: none !important;
        width: 0 !important;
      }

      .booking__date > .booking__input:last-child::after {
        @apply absolute bg-gray-400 transition-opacity duration-200 ease-in-out;
        bottom: 15px;
        content: '';
        left: -1px;
        top: 15px;
        width: 2px;
      }

      .booking__input {
        @apply border-b border-gray-400/70 rounded-none;
        border: none;
        &_people {
          @apply border-b-0 border-l-0;
        }
      }

      .booking__submit_btn {
        @apply h-[45px];
      }

      .booking__submit {
        @apply px-4 pb-4 pt-0;
      }
    }

    &__date_error .booking__input {
      @apply text-red-400;
    }

    &__input {
      @media screen and (max-width: 600px) {
        @apply h-[65px];
      }

      &.error span {
        @apply text-red-400;
      }

      &:not(.booking__input_first)::before {
        @apply absolute bg-gray-300 transition-opacity duration-200 ease-in-out;
        bottom: 15px;
        content: '';
        left: -1px;
        top: 15px;
        width: 2px;
      }
    }
  }
</style>
