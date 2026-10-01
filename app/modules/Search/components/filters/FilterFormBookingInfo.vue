<script setup lang="ts">
  import type { IHotelSearchItem } from '#shared/types/response/search.response';
  import { mdiAccountOutline, mdiCalendarMonthOutline, mdiMagnify, mdiTuneVariant } from '@mdi/js';
  import useSearch from '~/common/stores/useSearchInitData';
  import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import BookingSearchLocationModal from '~/modules/Booking/components/BookingSearchLocationModal.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import { useBookingQueryUtils } from '~/modules/Booking/composables/useBookingQueryUtils';
  import { BookingService } from '~/modules/Booking/services/BookingService';
  import { useBookingData } from '~/modules/Booking/stores/useBookingData';
  import { useBookingUI } from '~/modules/Booking/stores/useBookingUI';
  import type { IQueryBooking } from '~/modules/Booking/types/query.types';
  import type {
    ICitySearchItem,
    IListingTypeSearchItem,
  } from '~/modules/Booking/types/response.types';
  import { useCatalog } from '~/modules/Search/stores/useCatalog';
  import { useFilters } from '~/modules/Search/stores/useFilters';
  import useMapCatalog from '~/modules/Search/stores/useMapCatalog';
  import type { FiltersDTO } from '~/modules/Search/types/dto.types';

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

  // Booking composables
  const bookingData = useBookingData();

  const {
    isLocationModalOpen,
    isDateModalOpen,
    openLocationModal,
    openDateModal,
    closeLocationModal,
  } = useBookingUI();

  const { parseBookingRouteQuery, beautifyDate } = useBookingQueryUtils();

  // Booking service
  const bookingService = new BookingService();

  // Search data
  const { cities, listingTypes } = useSearch();
  const catalog = useCatalog();
  const filters = useFilters();
  const { filtersModalIsOpen, chosenFilters } = storeToRefs(filters);

  const route = useRoute();

  // Computed properties
  const dates = computed(() => ({
    from: bookingData.bookingDates.from,
    to: bookingData.bookingDates.to,
  }));

  const selectedLocation = computed(() => {
    if (bookingData.selectedHotel) {
      return bookingData.selectedHotel.name;
    }
    if (bookingData.selectedListingType) {
      return bookingData.selectedListingType.name;
    }
    if (bookingData.selectedCity) {
      return bookingData.selectedCity.cityName;
    }
    return null;
  });

  const citySlug = computed(() => bookingData.selectedCity?.slug ?? null);

  // Computed property for booking query parameters
  const bookingQueryParams = computed(() => bookingService.getBookingQueryLinkParameters());
  const searchCities = computed<ICitySearchItem[]>(() => cities.value);
  const searchListingTypes = computed<IListingTypeSearchItem[]>(() => listingTypes.value);

  function cleanObject<T extends object>(obj: T): Partial<T> {
    const entries = Object.entries(obj) as [keyof T, T[keyof T]][];

    return Object.fromEntries(entries.filter(([_, value]) => value != null)) as Partial<T>;
  }

  watch(citySlug, async (newCitySlug, oldCitySlug) => {
    // Prevent navigation if citySlug hasn't actually changed or is initial load
    if (!newCitySlug || newCitySlug === oldCitySlug) return;
    const filtersQueryParameters: Partial<FiltersDTO> = cleanObject(
      filters.parseQueryParams(route.query),
    );
    await navigateTo(
      {
        path: catalog.getRedirectPath(citySlug.value),
        query: {
          ...bookingQueryParams.value,
          ...filtersQueryParameters,
        },
      },
      { external: true },
    );
  });

  let debounceTimer: NodeJS.Timeout | null = null;

  const debouncedBookingParamsWatch = async () => {
    if (debounceTimer) {
      clearTimeout(debounceTimer);
    }

    debounceTimer = setTimeout(async () => {
      const filtersQueryParameters: Partial<FiltersDTO> = cleanObject(
        filters.parseQueryParams(route.query),
      );
      await navigateTo({
        path: catalog.getRedirectPath(),
        query: {
          ...bookingQueryParams.value,
          ...filtersQueryParameters,
        },
      });
      const query = { ...route.query };
      const bookingParameters: IQueryBooking = parseBookingRouteQuery(query);
      const citySlug = (route.params.citySlug as string) || null;
      catalog.createBookingDTO(bookingParameters, citySlug);
      catalog.debouncedRefreshListingList();
      const { mapModalIsOpen } = useMapCatalog();
      if (mapModalIsOpen.value) {
        await refreshNuxtData('map-listings-list');
      }
    }, 300);
  };

  watch([bookingData.bookingDates, bookingData.peopleCount], debouncedBookingParamsWatch, {
    deep: true,
  });

  // Event handlers for booking components
  const handleCitySelect = (city: ICitySearchItem) => {
    bookingData.setSelectedCity(city);
  };

  const handleListingTypeSelect = (listingType: IListingTypeSearchItem) => {
    chosenFilters.value.housingTypesId = [listingType.id];
    closeLocationModal();
  };

  const handleHotelSelect = async (hotel: IHotelSearchItem) => {
    bookingData.setSelectedHotel(hotel);
    const bookingService = new BookingService();
    await bookingService.goToHotel(hotel);
  };

  const handleDateSave = (dates: { from: Date; to: Date }) => {
    bookingData.setBookingDates(dates.from, dates.to);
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
          @click="filtersModalIsOpen = true"
                    class="booking__submit_btn btn-primary"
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
