<script setup lang="ts">
import { formatLocalDate } from '#shared/booking/stayQuery';
  import type {
    ICitySearchItem,
    IHotelSearchItem,
    IListingTypeSearchItem,
  } from '#shared/types/response/search.response';
      import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import { useBookingSearchFields } from '~/common/ui/booking/useBookingSearchFields';
  import BookingSearchLocationModal from '~/modules/Booking/components/BookingSearchLocationModal.vue';
  import TourSearchLocationModal from '~/modules/Booking/components/TourSearchLocationModal.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import { useNotificationStore } from '~/common/notifications/useNotifications';
  import { useBookingUI } from '~/modules/Booking/stores/useBookingUI';
  import { useSearchStore, type TourCatalogSearch } from '~/modules/Search/stores/useSearchStore';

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
      class="hidden overflow-hidden rounded-2xl border-[1px] border-solid border-[rgba(106,109,117,0.3)] bg-neutral-50 text-secondary-900 shadow-sm max-[950px]:block"
    >
      <button
        type="button"
        class="flex h-[65px] w-full items-center gap-2 rounded-none bg-transparent pl-4 text-left text-secondary-900 shadow-none"
        aria-label="Выберите маршрут"
        @click="openLocationModal"
      >
        <UIcon
          name="i-lucide-search"
          class="size-6"
          :class="missingArrival || missingDepart ? '!text-error-700' : undefined"
        />
        <span v-if="!isTours" class="min-w-0 truncate">{{
          selectedLocation || 'Город или отель'
        }}</span>
        <span v-else-if="!tourRouteStarted" class="min-w-0 truncate !text-error-700">
          Откуда и куда
        </span>
        <span v-else class="min-w-0">
          <span
            class="block truncate"
            :class="tourArrival ? '!text-secondary-900' : '!text-error-700'"
          >
            {{ tourArrival || 'Куда не выбрано' }}
          </span>
          <span
            class="block truncate text-xs"
            :class="tourDepart ? '!text-secondary-500' : '!text-error-700'"
          >
            {{ tourDepart ? `Вылет из ${tourDepart}` : 'Откуда не выбрано' }}
          </span>
        </span>
      </button>

      <div class="relative grid grid-cols-2">
        <span
          aria-hidden="true"
          class="pointer-events-none absolute inset-y-[15px] left-1/2 z-10 w-[2px] bg-[#d9d9d9]"
        />
        <button
          type="button"
          class="flex h-[65px] min-w-0 items-center gap-2 rounded-none bg-transparent pl-4 text-left shadow-none"
          :class="missingCheckIn ? '!text-error-700' : 'text-secondary-900'"
          aria-label="Выберите дату заезда"
          @click="openDateModal"
        >
          <UIcon
            name="i-lucide-calendar"
            class="size-6"
            :class="missingCheckIn ? '!text-error-700' : undefined"
          />
          <span class="min-w-0 truncate">{{
            dates.from ? beautifyDate(dates.from) : 'Заезд'
          }}</span>
        </button>
        <button
          type="button"
          class="flex h-[65px] min-w-0 items-center gap-2 rounded-none bg-transparent pl-4 text-left shadow-none"
          :class="missingCheckOut ? '!text-error-700' : 'text-secondary-900'"
          aria-label="Выберите дату выезда"
          @click="openDateModal"
        >
          <UIcon
            name="i-lucide-calendar"
            class="size-6"
            :class="missingCheckOut ? '!text-error-700' : undefined"
          />
          <span class="min-w-0 truncate">{{ dates.to ? beautifyDate(dates.to) : 'Выезд' }}</span>
        </button>
      </div>

      <SetGuestSelector v-model:peaple-count="bookingData.peopleCount">
        <template #activator="{ activatorProps, describedGroup }">
          <button
            type="button"
            class="flex h-[65px] w-full items-center gap-2 rounded-none bg-transparent pl-4 text-left text-secondary-900 shadow-none"
            aria-label="Выберите количество гостей"
            v-bind="activatorProps"
          >
            <UIcon name="i-lucide-user" class="size-6" />
            <span class="min-w-0 truncate">{{ describedGroup }}</span>
          </button>
        </template>
      </SetGuestSelector>

      <div class="px-4 pb-4">
        <UButton
          v-if="isTours"
          block
          color="primary"
          class="mb-3"
          :loading="findingTours"
          @click="findTours"
        >
          <template #leading>
            <UIcon name="i-lucide-search" class="size-6" />
          </template>
          Найти туры
        </UButton>
        <UButton
          v-if="showFilters && searchStore.catalogKind !== 'tours'"
          block
          color="primary"
  
          @click="emit('open-filters')"
        >
          <template #leading>
            <UIcon name="i-lucide-sliders-horizontal" class="size-6" />
          </template>
          {{ isTours ? 'Фильтры' : 'Фильтры жилья' }}
        </UButton>
      </div>
    </div>
    <div class="booking__desktop bg-neutral-50 max-[950px]:hidden">
      <button
        type="button"
        aria-label="Выберите локацию"
        class="booking__input booking__input_first booking__location text-left"
        @click="openLocationModal"
      >
        <UIcon
          name="i-lucide-search"
          class="size-6"
          :class="missingArrival || missingDepart ? '!text-error-700' : undefined"
        />
        <span v-if="!isTours && !selectedLocation">Выберите курорт</span>
        <span v-else-if="!isTours" class="min-w-0 truncate">{{ selectedLocation }}</span>
        <span v-else-if="!tourRouteStarted" class="!text-error-700">Откуда и куда</span>
        <div v-else class="min-w-0">
          <span
            class="block truncate"
            :class="tourArrival ? '!text-secondary-900' : '!text-error-700'"
          >
            {{ tourArrival || 'Куда не выбрано' }}
          </span>
          <span
            class="block truncate text-xs"
            :class="tourDepart ? '!text-secondary-500' : '!text-error-700'"
          >
            {{ tourDepart ? `Вылет из ${tourDepart}` : 'Откуда не выбрано' }}
          </span>
        </div>
      </button>
      <div :class="['booking__date']">
        <button
          type="button"
          aria-label="Выберите dates"
          class="booking__input text-left"
          :class="missingCheckIn ? '!text-error-700' : undefined"
          @click="openDateModal"
        >
          <UIcon
            name="i-lucide-calendar"
            class="size-6"
            :class="missingCheckIn ? '!text-error-700' : undefined"
          />
          <span v-if="!dates.from">Заезд</span>
          <span v-else>{{ beautifyDate(dates.from) }}</span>
        </button>
        <button
          type="button"
          aria-label="Выберите dates"
          class="booking__input text-left"
          :class="missingCheckOut ? '!text-error-700' : undefined"
          @click="openDateModal"
        >
          <UIcon
            name="i-lucide-calendar"
            class="size-6"
            :class="missingCheckOut ? '!text-error-700' : undefined"
          />
          <span v-if="!dates.to">Выезд</span>
          <span v-else>{{ beautifyDate(dates.to) }}</span>
        </button>
      </div>
      <SetGuestSelector v-model:peaple-count="bookingData.peopleCount">
        <template #activator="{ activatorProps, describedGroup }">
          <button
            type="button"
            aria-label="Выберите количество гостей"
            class="booking__input text-left"
            v-bind="activatorProps"
          >
            <UIcon name="i-lucide-user" class="size-6" />
            <span>{{ describedGroup }}</span>
          </button>
        </template>
      </SetGuestSelector>
      <div class="booking__submit">
        <UButton
          aria-label="show listings"
          block
          color="primary"
          class="w-full"
          :loading="findingTours"
          @click="isTours ? findTours() : openLocationModal()"
        >
          <template #leading>
            <UIcon name="i-lucide-search" class="size-6" />
          </template>
          {{ isTours ? 'Найти туры' : 'Найти жилье' }}
        </UButton>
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
  <UButton
    v-if="showFilters && searchStore.catalogKind === 'tours'"
    block
    color="secondary"
    class="mt-4 min-[950px]:hidden"
    @click="emit('open-filters')"
  >
    <template #leading>
      <UIcon name="i-lucide-sliders-horizontal" class="size-6" />
    </template>
    Фильтры жилья
  </UButton>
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
    box-shadow: 0 1px 2px 0 rgb(0 0 0 / 0.05);
    color: var(--color-secondary-900);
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
      color: var(--color-secondary-900);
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
