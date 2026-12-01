<!-- /Users/sergeymolchanov/WebstormProjects/AuraTour/app/modules/Booking/components/UniversalBookingModal.vue -->
<script setup lang="ts">
  import type { AleanDepartCityOption } from '#shared/types/dto/alean-tour-catalog.dto';
  import type { IHotelSearchItem } from '#shared/types/response/search.response';
      import { useBookingQueryUtils } from '~/modules/Booking';
  import BookingSearchLocation from '~/common/ui/booking/BookingSearchLocation.vue';
  import TourSearchLocation from '~/common/ui/booking/TourSearchLocation.vue';
  import { useBookingData } from '~/common/stores/useBookingData';
  import { useBookingSearchFields } from '~/common/ui/booking/useBookingSearchFields';
  import { useNotificationStore } from '~/common/notifications/useNotifications';
  import GuestSelectorPanel from '~/modules/Booking/components/GuestSelectorPanel.vue';
  import AppModal from '~/common/ui/base/AppModal.vue';
  import type {
    ICitySearchItem,
    IListingTypeSearchItem,
  } from '~/modules/Booking/types/response.types';

  const props = defineProps<{
    modelValue: boolean;
    cities: ICitySearchItem[];
    listingTypes: IListingTypeSearchItem[];
    departCities: AleanDepartCityOption[];
    dateFrom: Date | null;
    dateTo: Date | null;
    startStep?: 'location' | 'dates' | 'guests';
    singleStep?: boolean;
    submit: () => Promise<boolean>;
  }>();
  const { beautifyDate, calculateDaysBetweenDates } = useBookingQueryUtils();
  const bookingData = useBookingData();
  const { tourSearchAlert } = useBookingSearchFields();
  const notifications = useNotificationStore();
  const device = useDevice();
  const AsyncBookingDatePicker = defineAsyncComponent(
    () => import('~/modules/Booking/components/BookingDatePicker.vue'),
  );
  const emit = defineEmits<{
    (e: 'update:modelValue', v: boolean): void;
    (e: 'select-city', city: ICitySearchItem): void;
    (e: 'select-listing-type', type: IListingTypeSearchItem): void;
    (e: 'select-hotel', hotel: IHotelSearchItem): void;
    (e: 'select-depart-city', city: AleanDepartCityOption): void;
    (e: 'select-all-abkhazia'): void;
    (e: 'save-dates', dates: { from: Date; to: Date }): void;
    (e: 'close'): void;
  }>();

  interface IPeopleCount {
    adults: number;
    children: number;
    childrenAges: (number | null)[];
  }
  const peapleCount = defineModel<IPeopleCount>('peaple-count', {
    default: () => ({ adults: 2, children: 0, childrenAges: [] }),
  });

  const isOpen = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v),
  });

  type Step = 'location' | 'dates' | 'guests';
  const currentTab = ref<Step>(props.startStep ?? 'location');
  const stepTitle = computed(() => {
    if (currentTab.value === 'location' && bookingData.searchMode === 'tours') {
      return 'Куда летим';
    }

    return {
      location: 'Куда едем',
      dates: 'Даты поездки',
      guests: 'Гости',
    }[currentTab.value];
  });
  const range = ref<{ start: Date | null; end: Date | null }>({
    start: props.dateFrom ?? null,
    end: props.dateTo ?? null,
  });
  const showDatePicker = ref(false);

  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  watch(
    [currentTab, isOpen],
    () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      timeoutId = setTimeout(() => {
        showDatePicker.value = currentTab.value === 'dates' && isOpen.value;
      }, 200);
    },
    { immediate: true },
  );
  watch(
    () => props.modelValue,
    (open) => {
      if (open) currentTab.value = props.startStep ?? 'location';
    },
  );

  function handleCitySelect(city: ICitySearchItem) {
    emit('select-city', city);
    if (bookingData.searchMode !== 'tours') {
      currentTab.value = 'dates';
    }
  }
  function handleTypeSelect(type: IListingTypeSearchItem) {
    emit('select-listing-type', type);
    currentTab.value = 'dates';
  }
  function handleHotelSelect(hotel: IHotelSearchItem) {
    emit('select-hotel', hotel);
    currentTab.value = 'dates';
  }
  function close() {
    emit('close');
    isOpen.value = false;
  }
  function saveDatesAndClose() {
    if (range.value.start && range.value.end) {
      emit('save-dates', { from: range.value.start, to: range.value.end });
    }
    close();
  }
  function continueFromDates() {
    if (!range.value.start || !range.value.end) {
      if (bookingData.searchMode === 'tours') {
        dateAttempted.value = true;
        notifications.error('Выберите даты заезда и выезда');
      }
      return;
    }
    if (props.singleStep) {
      saveDatesAndClose();
    } else {
      emit('save-dates', { from: range.value.start, to: range.value.end });
      currentTab.value = 'guests';
    }
  }
  const submitLoading = ref(false);
  const dateAttempted = ref(false);
  const steps = ['location', 'dates', 'guests'] as const;
  const tabItems = [
    { label: 'Направление', value: 'location' },
    { label: 'Даты', value: 'dates' },
    { label: 'Гости', value: 'guests' },
  ];
  const selectedTab = computed({
    get: () => currentTab.value,
    set: (value: string) => requestStep(value),
  });

  function hasTourRoute() {
    return Boolean(bookingData.selectedDepartCity) && (bookingData.tourAllAbkhazia || Boolean(bookingData.selectedCity));
  }

  function hasTourDates() {
    return Boolean(range.value.start && range.value.end);
  }

  function blockedTourStep(next: Step) {
    if (bookingData.searchMode !== 'tours') return '';

    const nextIndex = steps.indexOf(next);
    if (nextIndex >= 1 && !hasTourRoute()) {
      return tourSearchAlert(true);
    }
    if (nextIndex >= 2 && !hasTourDates()) {
      return 'Выберите даты заезда и выезда';
    }
    return '';
  }

  function requestStep(next: unknown) {
    if (next !== 'location' && next !== 'dates' && next !== 'guests') return;
    const forward = steps.indexOf(next) > steps.indexOf(currentTab.value);
    if (forward) {
      const message = blockedTourStep(next);
      if (message) {
        if (notifications.current?.message !== message || !notifications.isVisible) {
          notifications.error(message);
        }
        dateAttempted.value = !hasTourDates();
        return;
      }
    }

    if (currentTab.value === 'dates' && hasTourDates()) {
      emit('save-dates', { from: range.value.start as Date, to: range.value.end as Date });
    }

    currentTab.value = next;
  }

  function handleDepartCitySelect(city: AleanDepartCityOption) {
    emit('select-depart-city', city);
  }

  function handleAllAbkhaziaSelect() {
    emit('select-all-abkhazia');
  }

  function handleNeedDepartCity() {
    notifications.error('Сначала выберите город вылета');
  }

  function onTourDestinationSelected() {
    requestStep('dates');
  }

  watch(
    () => [
      bookingData.selectedDepartCity,
      bookingData.selectedCity,
      bookingData.tourAllAbkhazia,
      range.value.start,
      range.value.end,
    ],
    () => {
      if (hasTourDates()) dateAttempted.value = false;
    },
  );

  async function handleSubmit() {
    if (bookingData.searchMode === 'tours') {
      if (!hasTourRoute()) {
        notifications.error(tourSearchAlert(true));
        currentTab.value = 'location';
        return;
      }
      if (!hasTourDates()) {
        notifications.error('Выберите даты заезда и выезда');
        dateAttempted.value = true;
        currentTab.value = 'dates';
        return;
      }
    }

    submitLoading.value = true;
    const submitted = await props.submit();
    submitLoading.value = false;
    if (submitted === false) return;
    await nextTick(() => {
      close();
    });
  }
</script>

<template>
  <AppModal v-model:open="isOpen" :title="stepTitle" modal-class="max-w-[640px]">
    <div
      class="flex flex-col"
      :class="bookingData.searchMode === 'tours' || !device.isMobile ? 'max-h-[70vh]' : undefined"
    >
      <div v-if="!props.singleStep" class="mb-3">
        <UTabs
          v-model="selectedTab"
          :items="tabItems"
          :content="false"
          activation-mode="manual"
          color="primary"
          class="min-w-0 flex-1"
        />
        </div>

      <div class="min-h-0 flex-1 overflow-y-auto">
          <div
            v-show="currentTab === 'location' && (!props.singleStep || props.startStep === 'location')"
            class="mt-4"
            :class="bookingData.searchMode === 'tours' && 'flex h-full min-h-0 flex-col'"
          >
            <TourSearchLocation
              v-if="bookingData.searchMode === 'tours'"
              class="min-h-0 flex-1"
              :depart-cities="departCities"
              :cities="cities"
              :selected-depart-city="bookingData.selectedDepartCity"
              :selected-city="bookingData.selectedCity"
              :tour-all-abkhazia="bookingData.tourAllAbkhazia"
              @depart-city-select="handleDepartCitySelect"
              @city-select="handleCitySelect"
              @all-abkhazia-select="handleAllAbkhaziaSelect"
              @need-depart-city="handleNeedDepartCity"
              @destination-selected="onTourDestinationSelected"
            />
            <BookingSearchLocation
              v-else
              :cities="cities"
              :listing-types="listingTypes"
              @city-select="handleCitySelect"
              @listing-type-select="handleTypeSelect"
              @hotel-select="handleHotelSelect"
            />
          </div>

          <div
            v-show="currentTab === 'dates' && (!props.singleStep || props.startStep === 'dates')"
            class="p-2"
          >
            <div
              v-if="!range.start && !range.end"
              class="header__dates dates mb-4"
              :class="{ '!text-error-700': dateAttempted && !range.start && !range.end }"
            >
              <h2 class="text-lg font-semibold tracking-tight text-secondary-900">Заезд</h2>
              <p class="text-sm leading-6 text-secondary-500">Введите даты поездки чтобы увидеть цены</p>
            </div>
            <div v-else class="header__dates mb-4">
              <h2 class="text-lg font-semibold tracking-tight text-secondary-900">
                {{ beautifyDate(range.start || new Date()) }} -
                {{ beautifyDate(range.end || new Date()) }}
              </h2>
              <p class="text-sm leading-6 text-secondary-500">
                {{ calculateDaysBetweenDates(range.start || new Date(), range.end || new Date()) }}
              </p>
            </div>
            <Suspense>
              <template #default>
                <component
                  :is="AsyncBookingDatePicker"
                  v-if="showDatePicker"
                  v-model:range="range"
                />
              </template>
              <template #fallback>
                <div class="min-h-[270px]" />
              </template>
            </Suspense>
            <UButton
              v-if="props.singleStep && showDatePicker"
              color="primary"
              block
              class="mt-4"
              @click="saveDatesAndClose"
            >
              Сохранить
            </UButton>
          </div>

          <div
            v-show="currentTab === 'guests' && (!props.singleStep || props.startStep === 'guests')"
            class="p-2"
          >
            <GuestSelectorPanel v-model:peaple-count="peapleCount" />
          </div>
        </div>
    </div>

    <template v-if="currentTab === 'dates'" #footer>
      <UButton
        color="primary"
        block
        class="rounded-full"
        :disabled="!range.start || !range.end"
        @click="continueFromDates"
      >
        {{ props.singleStep ? 'Сохранить' : 'Продолжить' }}
      </UButton>
    </template>
    <template v-else-if="currentTab === 'guests'" #footer>
      <UButton
        color="primary"
        block
        class="rounded-full"
        :loading="submitLoading"
        @click="!props.singleStep ? handleSubmit() : close()"
      >
        {{
          !props.singleStep
            ? bookingData.searchMode === 'tours'
              ? 'Найти туры'
              : 'Найти жилье'
            : 'Сохранить'
        }}
      </UButton>
    </template>
  </AppModal>
</template>
