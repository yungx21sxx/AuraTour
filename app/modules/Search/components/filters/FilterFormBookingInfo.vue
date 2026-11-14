<script setup lang="ts">
  import type { IHotelSearchItem } from '#shared/types/response/search.response';
  import { mdiAccountOutline, mdiCalendarMonthOutline, mdiMagnify, mdiTuneVariant } from '@mdi/js';
  import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import { useBookingSearchFields } from '~/common/ui/booking/useBookingSearchFields';
  import BookingSearchLocationModal from '~/modules/Booking/components/BookingSearchLocationModal.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import { BookingService } from '~/common/services/BookingService';
  import { useBookingUI } from '~/modules/Booking/stores/useBookingUI';
  import type { IListingTypeSearchItem } from '#shared/types/response/search.response';
  import { useSearchStore } from '~/modules/Search/stores/useSearchStore';

  const { light } = defineProps({
    light: {
      type: Boolean,
      required: false,
      default: false,
    },
  });

  defineOptions({
    inheritAttrs: false,
  });

  const attrs = useAttrs();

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

  const {
    isLocationModalOpen,
    isDateModalOpen,
    openLocationModal,
    openDateModal,
    closeLocationModal,
  } = useBookingUI();

  const search = useSearchStore();
  const { filtersModalOpen, chosenFilters } = storeToRefs(search);

  const handleListingTypeSelect = (listingType: IListingTypeSearchItem) => {
    chosenFilters.value.housingTypesId = [listingType.id];
    closeLocationModal();
  };

  const handleHotelSelect = async (hotel: IHotelSearchItem) => {
    bookingData.setSelectedHotel(hotel);
    const bookingService = new BookingService();
    await bookingService.goToHotel(hotel);
  };
</script>

<template>
  <form
    aria-label="Основной поиск жилья"
    :class="[
      'booking',
      {
        light: light,
      },
      attrs.class,
    ]"
    v-bind="$attrs"
  >
    <div
      class="hidden overflow-hidden rounded-2xl border-[1px] border-solid border-[rgba(106,109,117,0.3)] bg-md3-surface text-md3-onSurface shadow-sm max-[950px]:block"
    >
      <v-card
        color="surface"
        class="flex h-[65px] w-full items-center gap-2 rounded-none bg-transparent pl-4 text-md3-onSurface shadow-none"
        :ripple="{ class: 'ripple-color' }"
        aria-label="Выберите курорт"
        @click="openLocationModal"
      >
        <v-icon :icon="mdiMagnify" />
        <span class="min-w-0 truncate">{{ selectedLocation || 'Город или отель' }}</span>
      </v-card>

      <div class="relative grid grid-cols-2">
        <span
          aria-hidden="true"
          class="pointer-events-none absolute inset-y-[15px] left-1/2 z-10 w-[2px] bg-[#d9d9d9]"
        />
        <v-card
          color="surface"
          class="flex h-[65px] min-w-0 items-center gap-2 rounded-none bg-transparent pl-4 text-md3-onSurface shadow-none"
          :ripple="{ class: 'ripple-color' }"
          aria-label="Выберите дату заезда"
          @click="openDateModal"
        >
          <v-icon :icon="mdiCalendarMonthOutline" />
          <span class="min-w-0 truncate">{{
            dates.from ? beautifyDate(dates.from) : 'Заезд'
          }}</span>
        </v-card>
        <v-card
          color="surface"
          class="flex h-[65px] min-w-0 items-center gap-2 rounded-none bg-transparent pl-4 text-md3-onSurface shadow-none"
          :ripple="{ class: 'ripple-color' }"
          aria-label="Выберите дату выезда"
          @click="openDateModal"
        >
          <v-icon :icon="mdiCalendarMonthOutline" />
          <span class="min-w-0 truncate">{{ dates.to ? beautifyDate(dates.to) : 'Выезд' }}</span>
        </v-card>
      </div>

      <SetGuestSelector v-model:peaple-count="bookingData.peopleCount">
        <template #activator="{ activatorProps, describedGroup }">
          <v-card
            color="surface"
            class="flex h-[65px] w-full items-center gap-2 rounded-none bg-transparent pl-4 text-md3-onSurface shadow-none"
            aria-label="Выберите количество гостей"
            :ripple="{ class: 'ripple-color' }"
            v-bind="activatorProps"
          >
            <v-icon :icon="mdiAccountOutline" />
            <span class="min-w-0 truncate">{{ describedGroup }}</span>
          </v-card>
        </template>
      </SetGuestSelector>

      <div class="px-4 pb-4">
        <v-btn
          block
          :prepend-icon="mdiTuneVariant"
          class="booking__submit_btn btn-primary"
          @click="filtersModalOpen = true"
        >
          Фильтры жилья
        </v-btn>
      </div>
    </div>
    <div class="booking__desktop bg-md3-surface max-[950px]:hidden">
      <v-card
        aria-label="Выберите локацию"
        class="booking__input booking__input_first booking__location"
        @click="openLocationModal"
      >
        <v-icon :icon="mdiMagnify"></v-icon>
        <span v-if="!selectedLocation">Выберите курорт</span>
        <div v-else>
          <span>{{ selectedLocation }}</span>
        </div>
      </v-card>
      <div :class="['booking__date']">
        <v-card
          aria-label="Выберите dates"
          class="booking__input"
          :ripple="{ class: 'ripple-color' }"
          @click="openDateModal"
        >
          <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
          <span v-if="!dates.from">Заезд</span>
          <span v-else>{{ beautifyDate(dates.from) }}</span>
        </v-card>
        <v-card
          aria-label="Выберите dates"
          class="booking__input"
          :ripple="{ class: 'ripple-color' }"
          @click="openDateModal"
        >
          <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
          <span v-if="!dates.to">Выезд</span>
          <span v-else>{{ beautifyDate(dates.to) }}</span>
        </v-card>
      </div>
      <SetGuestSelector v-model:peaple-count="bookingData.peopleCount">
        <template #activator="{ activatorProps, describedGroup }">
          <v-card
            aria-label="Выберите количество гостей"
            class="booking__input"
            :ripple="{ class: 'ripple-color' }"
            v-bind="activatorProps"
          >
            <v-icon :icon="mdiAccountOutline"></v-icon>
            <span>{{ describedGroup }}</span>
          </v-card>
        </template>
      </SetGuestSelector>
      <div class="booking__submit">
        <v-btn
          aria-label="show listings"
          :prepend-icon="mdiMagnify"
          width="100%"
          class="booking__submit_btn btn-primary"
          @click="openLocationModal"
          >Найти жилье
        </v-btn>
      </div>
    </div>
  </form>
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
  @media screen and (max-width: 950px) {
    .booking__desktop {
      display: none !important;
    }
  }

  .amount {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;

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

  .booking {
    width: 100%;

    &__date {
      display: flex;
      gap: 16px;
    }
  }

  .booking__desktop {
    display: grid;
    grid-template-columns: 270px 1fr 0.7fr 170px;
    @apply shadow-sm text-md3-onSurface;
    border: 1px solid rgba(106, 109, 117, 0.3);
    align-items: center;
    //margin-top: 32px;
    border-radius: 16px;
    padding-right: 16px;

    .booking__input {
      background: rgba(255, 255, 255, 0) !important;
      padding-left: 16px;
      width: 100%;
      display: flex;
      gap: 8px;
      align-items: center;
      height: 65px;
      border-radius: 0;
      @apply text-md3-onSurface;
      box-shadow: none;

      &.error span {
        color: #ff7878;
      }

      &:not(&_first)::before {
        background: #d9d9d9;
        bottom: 15px;
        content: '';
        left: -1px;
        position: absolute;
        top: 15px;
        transition: opacity 0.2s ease;
        width: 2px;
      }
    }
  }
</style>
