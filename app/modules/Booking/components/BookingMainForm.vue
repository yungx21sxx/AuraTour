<script setup lang="ts">
  import type { IHotelSearchItem } from '#shared/types/response/search.response';
      import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import { useBookingSearchFields } from '~/common/ui/booking/useBookingSearchFields';
  import BookingSearchLocationModal from '~/modules/Booking/components/BookingSearchLocationModal.vue';
  import TourSearchLocationModal from '~/modules/Booking/components/TourSearchLocationModal.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import UniversalBookingModal from '~/modules/Booking/components/UniversalBookingModal.vue';
  import { useBookingService } from '~/common/services/BookingService';
  import { useNotificationStore } from '~/common/notifications/useNotifications';
  import type { IListingTypeSearchItem } from '~/modules/Booking/types/response.types';

  const {
    bookingData,
    dates,
    selectedLocation,
    locationSubtitle,
    searchCities,
    searchListingTypes,
    searchDepartCities,
    beautifyDate,
    handleCitySelect,
    handleDepartCitySelect,
    handleAllAbkhaziaSelect,
    handleDateSave,
    hasTourDepartCity,
    hasTourArrival,
    tourSearchAlert,
  } = useBookingSearchFields();

  const { isMobileOrTablet } = useDevice();

  const bookingService = useBookingService();

  const emit = defineEmits(['submit']);

  const notifications = useNotificationStore();
  const dateInputError = ref(false);
  const routeError = ref(false);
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

  function clearResolvedTourErrors() {
    if (hasTourDepartCity() && hasTourArrival()) routeError.value = false;
    if (dates.value.from && dates.value.to) dateInputError.value = false;
  }

  async function onSubmit() {
    if (bookingData.searchMode === 'tours') {
      const hasDates = Boolean(dates.value.from && dates.value.to);
      routeError.value = !hasTourDepartCity() || !hasTourArrival();
      dateInputError.value = !hasDates;
      const message = tourSearchAlert(hasDates);

      if (message) {
        notifications.error(message);
        return false;
      }
    }

    emit('submit');
    await bookingService.goToCatalog();
    return true;
  }

  function handleListingTypeSelect(listingType: IListingTypeSearchItem) {
    bookingData.setSelectedListingType(listingType);
  }

  function handleHotelSelect(hotel: IHotelSearchItem) {
    bookingData.setSelectedHotel(hotel);
  }

  function handleNeedDepartCity() {
    notifications.error('Сначала выберите город вылета');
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

  watch(
    () => [
      bookingData.selectedDepartCity,
      bookingData.selectedCity,
      bookingData.tourAllAbkhazia,
      dates.value.from,
      dates.value.to,
    ],
    () => clearResolvedTourErrors(),
  );
</script>

<template>
  <div class="bg-neutral-50 rounded-2xl text-secondary-900">
    <div
      class="relative grid grid-cols-[270px_1fr_0.7fr_170px] items-center rounded-2xl pr-4 booking"
    >
      <button
        type="button"
        class="bg-transparent pl-4 w-full h-[65px] rounded-none shadow-none booking__input booking__input_first text-left"
        :class="routeError ? '!text-error-700' : 'text-secondary-900'"
        @click="openLocationModal"
      >
        <UIcon name="i-lucide-search" class="size-6" :class="routeError ? '!text-error-700' : undefined" />
        <span v-if="!selectedLocation && !locationSubtitle">
          {{ bookingData.searchMode === 'tours' ? 'Откуда и куда' : 'Город или отель' }}
        </span>
        <div v-else class="flex flex-col gap-0.5">
          <span class="font-medium text-sm">{{ selectedLocation || 'Куда летим' }}</span>
          <span
            v-if="locationSubtitle"
            class="text-xs"
            :class="routeError ? '!text-error-700' : 'text-secondary-500'"
          >
            {{ locationSubtitle }}
          </span>
        </div>
      </button>
      <div class="flex w-full booking__date">
        <button
          type="button"
          class="bg-transparent pl-4 w-full flex gap-2 items-center h-[65px] rounded-none shadow-none booking__input text-left"
          :class="dateInputError ? '!text-error-700' : 'text-secondary-900'"
          @click="openDateModal"
        >
          <UIcon
            name="i-lucide-calendar"
            class="size-6"
            :class="dateInputError ? '!text-error-700' : undefined"
          />
          <span v-if="!dates.from">Заезд</span>
          <span v-else>{{ beautifyDate(dates.from) }}</span>
        </button>
        <button
          type="button"
          class="bg-transparent pl-4 w-full flex gap-2 items-center h-[65px] rounded-none shadow-none booking__input text-left"
          :class="dateInputError ? '!text-error-700' : 'text-secondary-900'"
          @click="openDateModal"
        >
          <UIcon
            name="i-lucide-calendar"
            class="size-6"
            :class="dateInputError ? '!text-error-700' : undefined"
          />
          <span v-if="!dates.to">Выезд</span>
          <span v-else>{{ beautifyDate(dates.to) }}</span>
        </button>
      </div>

      <SetGuestSelector
        v-model:peaple-count="bookingData.peopleCount"
        :use-external-on-mobile="true"
        @open-external="openGuestsUniversal"
      >
        <template #activator="{ activatorProps, describedGroup }">
          <button
            type="button"
            class="bg-transparent pl-4 w-full flex gap-2 items-center h-[65px] text-secondary-900 rounded-none shadow-none booking__input text-left"
            v-bind="activatorProps"
          >
            <UIcon name="i-lucide-user" class="size-6" />
            <span>{{ describedGroup }}</span>
          </button>
        </template>
      </SetGuestSelector>

      <div class="booking__submit">
        <UButton color="primary" block class=" w-full" @click="onSubmit">
          {{ bookingData.searchMode === 'tours' ? 'Найти туры' : 'Найти жилье' }}
          <template #trailing>
            <UIcon name="i-lucide-circle-arrow-right" class="size-[18px]" />
          </template>
        </UButton>
      </div>
    </div>
  </div>

  <!-- Модальные окна -->
  <UniversalBookingModal
    v-model="isUniversalModalOpen"
    v-model:peaple-count="bookingData.peopleCount"
    :cities="searchCities"
    :listing-types="searchListingTypes"
    :depart-cities="searchDepartCities"
    :date-from="dates.from"
    :date-to="dates.to"
    :start-step="universalStartStep"
    :single-step="universalSingleStep"
    :submit="onSubmit"
    @select-city="handleCitySelect"
    @select-listing-type="handleListingTypeSelect"
    @select-hotel="handleHotelSelect"
    @select-depart-city="handleDepartCitySelect"
    @select-all-abkhazia="handleAllAbkhaziaSelect"
    @save-dates="handleDateSave"
    @close="handleUniversalClose"
  />

  <TourSearchLocationModal
    v-if="bookingData.searchMode === 'tours'"
    v-model="isLocationModalOpen"
    :depart-cities="searchDepartCities"
    :cities="searchCities"
    :selected-depart-city="bookingData.selectedDepartCity"
    :selected-city="bookingData.selectedCity"
    :tour-all-abkhazia="bookingData.tourAllAbkhazia"
    @select-depart-city="handleDepartCitySelect"
    @select-city="handleCitySelect"
    @select-all-abkhazia="handleAllAbkhaziaSelect"
    @need-depart-city="handleNeedDepartCity"
  />
  <BookingSearchLocationModal
    v-else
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
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1rem;
    background-color: #fff;

    &__info > * {
      display: block;
    }

    &__range {
      display: flex;
      gap: 0.5rem;
      align-items: center;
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
      display: grid;
      grid-template-columns: 0.7fr 1fr 1fr 140px;

      .location-region {
        display: none;
      }
    }

    @media screen and (max-width: 750px) {
      display: block;
      padding-right: 0;

      .booking__input::before {
        background: none !important;
        width: 0 !important;
      }

      .booking__date > .booking__input:last-child::after {
        position: absolute;
        background-color: #9ca3af;
        transition: opacity 200ms ease-in-out;
        bottom: 15px;
        content: '';
        left: -1px;
        top: 15px;
        width: 2px;
      }

      .booking__input {
        border: none;
        border-bottom: 1px solid rgb(156 163 175 / 0.7);
        border-radius: 0;
        &_people {
          border-bottom-width: 0;
          border-left-width: 0;
        }
      }

      .booking__submit_btn {
        height: 45px;
      }

      .booking__submit {
        padding: 0 1rem 1rem;
      }
    }

    &__date_error .booking__input {
      color: var(--color-error-400);
    }

    &__input {
      @media screen and (max-width: 600px) {
        height: 65px;
      }

      &.error span {
        color: var(--color-error-400);
      }

      &:not(.booking__input_first)::before {
        position: absolute;
        background-color: #d1d5db;
        transition: opacity 200ms ease-in-out;
        bottom: 15px;
        content: '';
        left: -1px;
        top: 15px;
        width: 2px;
      }
    }
  }
</style>
