<script setup lang="ts">
  import type {
    ICitySearchItem,
    IHotelSearchItem,
    IListingTypeSearchItem,
  } from '#shared/types/response/search.response';
  import { useSearchStore } from '~/modules/Search/stores/useSearchStore';
  import { formatLocalDate } from '#shared/booking/stayQuery';
  import { mdiAccountOutline, mdiCalendarMonthOutline, mdiMagnify, mdiTuneVariant } from '@mdi/js';
  import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import { useBookingSearchFields } from '~/common/ui/booking/useBookingSearchFields';
  import BookingSearchLocationModal from '~/modules/Booking/components/BookingSearchLocationModal.vue';
  import TourSearchLocationModal from '~/modules/Booking/components/TourSearchLocationModal.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import { useNotificationStore } from '~/common/notifications/useNotifications';
  import { useBookingUI } from '~/modules/Booking/stores/useBookingUI';
  import type { TourCatalogSearch } from '~/modules/Search/stores/useSearchStore';

  const {
    light = false,
    findingTours = false,
    showFilters = true,
  } = defineProps<{
    light?: boolean;
    findingTours?: boolean;
    showFilters?: boolean;
  }>();

  const searchStore = useSearchStore();

  const emit = defineEmits<{
    'open-filters': [];
    'find-tours': [tour: TourCatalogSearch];
    'select-city': [city: ICitySearchItem];
    'select-listing-type': [id: number];
    'select-hotel': [hotel: IHotelSearchItem];
  }>();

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
    searchDepartCities,
    beautifyDate,
    handleDepartCitySelect,
    handleAllAbkhaziaSelect,
    handleDateSave,
    tourSearchAlert,
  } = useBookingSearchFields();

  const {
    isLocationModalOpen,
    isDateModalOpen,
    openLocationModal,
    openDateModal,
    closeLocationModal,
  } = useBookingUI();

  const notifications = useNotificationStore();
  const isTours = computed(() => bookingData.searchMode === 'tours');

  const tourArrival = computed(() => {
    if (!isTours.value) return null;
    if (bookingData.tourAllAbkhazia) return 'Вся Абхазия';
    return bookingData.selectedCity?.cityName ?? null;
  });

  const tourDepart = computed(() =>
    isTours.value ? (bookingData.selectedDepartCity?.name ?? null) : null,
  );

  const tourRouteStarted = computed(() => Boolean(tourArrival.value || tourDepart.value));
  const missingArrival = computed(() => isTours.value && !tourArrival.value);
  const missingDepart = computed(() => isTours.value && !tourDepart.value);
  const missingCheckIn = computed(() => isTours.value && !dates.value.from);
  const missingCheckOut = computed(() => isTours.value && !dates.value.to);

  const handleListingTypeSelect = (listingType: IListingTypeSearchItem) => {
    emit('select-listing-type', listingType.id);
    closeLocationModal();
  };

  function handleNeedDepartCity() {
    notifications.error('Сначала выберите город вылета');
  }

  async function findTours() {
    const hasDates = Boolean(dates.value.from && dates.value.to);
    const message = tourSearchAlert(hasDates);
    if (message) {
      notifications.error(message);
      return;
    }

    const departCity = bookingData.selectedDepartCity;
    const checkIn = dates.value.from;
    const checkOut = dates.value.to;
    if (!departCity || !checkIn || !checkOut) return;

    emit('find-tours', {
      citySlug: bookingData.tourAllAbkhazia ? null : (bookingData.selectedCity?.slug ?? null),
      cityId: bookingData.tourAllAbkhazia ? null : (bookingData.selectedCity?.id ?? null),
      departCityCid: departCity.cid,
      checkIn: formatLocalDate(checkIn),
      checkOut: formatLocalDate(checkOut),
      adults: bookingData.peopleCount.adults,
      children: bookingData.peopleCount.children,
      childrenAges: bookingData.peopleCount.childrenAges,
    });
  }
</script>

<template>
  <form
    :aria-label="isTours ? 'Поиск туров' : 'Основной поиск жилья'"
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
        aria-label="Выберите маршрут"
        @click="openLocationModal"
      >
        <v-icon
          :icon="mdiMagnify"
          :class="missingArrival || missingDepart ? '!text-md3-error' : undefined"
        />
        <span v-if="!isTours" class="min-w-0 truncate">{{
          selectedLocation || 'Город или отель'
        }}</span>
        <span v-else-if="!tourRouteStarted" class="min-w-0 truncate !text-md3-error">
          Откуда и куда
        </span>
        <span v-else class="min-w-0">
          <span
            class="block truncate"
            :class="tourArrival ? '!text-md3-onSurface' : '!text-md3-error'"
          >
            {{ tourArrival || 'Куда не выбрано' }}
          </span>
          <span
            class="block truncate text-xs"
            :class="tourDepart ? '!text-md3-onSurfaceVariant' : '!text-md3-error'"
          >
            {{ tourDepart ? `Вылет из ${tourDepart}` : 'Откуда не выбрано' }}
          </span>
        </span>
      </v-card>

      <div class="relative grid grid-cols-2">
        <span
          aria-hidden="true"
          class="pointer-events-none absolute inset-y-[15px] left-1/2 z-10 w-[2px] bg-[#d9d9d9]"
        />
        <v-card
          color="surface"
          class="flex h-[65px] min-w-0 items-center gap-2 rounded-none bg-transparent pl-4 shadow-none"
          :class="missingCheckIn ? '!text-md3-error' : 'text-md3-onSurface'"
          :ripple="{ class: 'ripple-color' }"
          aria-label="Выберите дату заезда"
          @click="openDateModal"
        >
          <v-icon
            :icon="mdiCalendarMonthOutline"
            :class="missingCheckIn ? '!text-md3-error' : undefined"
          />
          <span class="min-w-0 truncate">{{
            dates.from ? beautifyDate(dates.from) : 'Заезд'
          }}</span>
        </v-card>
        <v-card
          color="surface"
          class="flex h-[65px] min-w-0 items-center gap-2 rounded-none bg-transparent pl-4 shadow-none"
          :class="missingCheckOut ? '!text-md3-error' : 'text-md3-onSurface'"
          :ripple="{ class: 'ripple-color' }"
          aria-label="Выберите дату выезда"
          @click="openDateModal"
        >
          <v-icon
            :icon="mdiCalendarMonthOutline"
            :class="missingCheckOut ? '!text-md3-error' : undefined"
          />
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
          v-if="isTours"
          block
          :prepend-icon="mdiMagnify"
          class="booking__submit_btn btn-primary mb-3"
          :loading="findingTours"
          @click="findTours"
        >
          Найти туры
        </v-btn>
        <v-btn
          v-if="showFilters && searchStore.catalogKind !== 'tours'"
          block
          :prepend-icon="mdiTuneVariant"
          class="booking__submit_btn btn-primary"
          @click="emit('open-filters')"
        >
          {{ isTours ? 'Фильтры' : 'Фильтры жилья' }}
        </v-btn>
      </div>
    </div>
    <div class="booking__desktop bg-md3-surface max-[950px]:hidden">
      <v-card
        aria-label="Выберите локацию"
        class="booking__input booking__input_first booking__location"
        @click="openLocationModal"
      >
        <v-icon
          :icon="mdiMagnify"
          :class="missingArrival || missingDepart ? '!text-md3-error' : undefined"
        />
        <span v-if="!isTours && !selectedLocation">Выберите курорт</span>
        <span v-else-if="!isTours" class="min-w-0 truncate">{{ selectedLocation }}</span>
        <span v-else-if="!tourRouteStarted" class="!text-md3-error">Откуда и куда</span>
        <div v-else class="min-w-0">
          <span
            class="block truncate"
            :class="tourArrival ? '!text-md3-onSurface' : '!text-md3-error'"
          >
            {{ tourArrival || 'Куда не выбрано' }}
          </span>
          <span
            class="block truncate text-xs"
            :class="tourDepart ? '!text-md3-onSurfaceVariant' : '!text-md3-error'"
          >
            {{ tourDepart ? `Вылет из ${tourDepart}` : 'Откуда не выбрано' }}
          </span>
        </div>
      </v-card>
      <div :class="['booking__date']">
        <v-card
          aria-label="Выберите dates"
          class="booking__input"
          :class="missingCheckIn ? '!text-md3-error' : undefined"
          :ripple="{ class: 'ripple-color' }"
          @click="openDateModal"
        >
          <v-icon
            :icon="mdiCalendarMonthOutline"
            :class="missingCheckIn ? '!text-md3-error' : undefined"
          />
          <span v-if="!dates.from">Заезд</span>
          <span v-else>{{ beautifyDate(dates.from) }}</span>
        </v-card>
        <v-card
          aria-label="Выберите dates"
          class="booking__input"
          :class="missingCheckOut ? '!text-md3-error' : undefined"
          :ripple="{ class: 'ripple-color' }"
          @click="openDateModal"
        >
          <v-icon
            :icon="mdiCalendarMonthOutline"
            :class="missingCheckOut ? '!text-md3-error' : undefined"
          />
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
          :loading="findingTours"
          @click="isTours ? findTours() : openLocationModal()"
          >{{ isTours ? 'Найти туры' : 'Найти жилье' }}
        </v-btn>
      </div>
    </div>
  </form>
  <TourSearchLocationModal
    v-if="isTours"
    v-model="isLocationModalOpen"
    :depart-cities="searchDepartCities"
    :cities="searchCities"
    :selected-depart-city="bookingData.selectedDepartCity"
    :selected-city="bookingData.selectedCity"
    :tour-all-abkhazia="bookingData.tourAllAbkhazia"
    @select-depart-city="handleDepartCitySelect"
    @select-city="emit('select-city', $event)"
    @select-all-abkhazia="handleAllAbkhaziaSelect"
    @need-depart-city="handleNeedDepartCity"
  />
  <BookingSearchLocationModal
    v-else
    v-model="isLocationModalOpen"
    :cities="searchCities"
    :listing-types="searchListingTypes"
    @select-city="emit('select-city', $event)"
    @select-listing-type="handleListingTypeSelect"
    @select-hotel="emit('select-hotel', $event)"
  />
  <BookingSetDateModal
    v-model="isDateModalOpen"
    :date-from="dates.from"
    :date-to="dates.to"
    @save="handleDateSave"
  />
  <v-btn
    v-if="showFilters && searchStore.catalogKind === 'tours'"
    block
    color="secondary"
    :prepend-icon="mdiTuneVariant"
    class="mt-4 min-[950px]:hidden"
    @click="emit('open-filters')"
  >
    Фильтры жилья
  </v-btn>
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
