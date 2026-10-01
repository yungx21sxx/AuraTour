<!-- /Users/sergeymolchanov/WebstormProjects/AuraTour/app/modules/Booking/components/UniversalBookingModal.vue -->
<script setup lang="ts">
  import type { IHotelSearchItem } from '#shared/types/response/search.response';
  import { mdiChevronLeft, mdiClose } from '@mdi/js';
  import { useBookingQueryUtils } from '~/modules/Booking';
  import BookingSearchLocation from '~/modules/Booking/components/BookingSearchLocation.vue';
  import GuestSelectorPanel from '~/modules/Booking/components/GuestSelectorPanel.vue';
  import type {
    ICitySearchItem,
    IListingTypeSearchItem,
  } from '~/modules/Booking/types/response.types';

  const props = defineProps<{
    modelValue: boolean;
    cities: ICitySearchItem[];
    listingTypes: IListingTypeSearchItem[];
    dateFrom: Date | null;
    dateTo: Date | null;
    startStep?: 'location' | 'dates' | 'guests';
    singleStep?: boolean;
    submit: () => Promise<void>;
  }>();
  const { beautifyDate, calculateDaysBetweenDates } = useBookingQueryUtils();
  const AsyncBookingDatePicker = defineAsyncComponent(
    () => import('~/modules/Booking/components/BookingDatePicker.vue'),
  );
  const emit = defineEmits<{
    (e: 'update:modelValue', v: boolean): void;
    (e: 'select-city', city: ICitySearchItem): void;
    (e: 'select-listing-type', type: IListingTypeSearchItem): void;
    (e: 'select-hotel', hotel: IHotelSearchItem): void;
    (e: 'save-dates', dates: { from: Date; to: Date }): void;
    (e: 'close'): void;
  }>();

  interface IPeopleCount {
    adults: number;
    children: number;
    childrenAges: (number | null)[];
  }
  const peapleCount = defineModel<IPeopleCount>('peaple-count', {
    default: { adults: 2, children: 0, childrenAges: [] },
  });

  const localModelValue = computed({
    get: () => props.modelValue,
    set: (v) => emit('update:modelValue', v),
  });

  type Step = 'location' | 'dates' | 'guests';
  const currentTab = ref<Step>(props.startStep ?? 'location');
  const stepTitle = computed(
    () =>
      ({
        location: 'Куда едем',
        dates: 'Даты поездки',
        guests: 'Гости',
      })[currentTab.value],
  );
  const range = ref<{ start: Date | null; end: Date | null }>({
    start: props.dateFrom ?? null,
    end: props.dateTo ?? null,
  });
  const { isMobileOrTablet } = useDevice();
  const showDatePicker = ref(false);

  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  watch(
    [currentTab, localModelValue],
    () => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }

      timeoutId = setTimeout(() => {
        showDatePicker.value = currentTab.value === 'dates' && localModelValue.value;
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
    currentTab.value = 'dates';
  }
  function handleTypeSelect(type: IListingTypeSearchItem) {
    emit('select-listing-type', type);
    currentTab.value = 'dates';
  }
  function handleHotelSelect(hotel: IHotelSearchItem) {
    emit('select-hotel', hotel);
    currentTab.value = 'dates';
  }
  function back() {
    if (currentTab.value === 'location') {
      emit('close');
      localModelValue.value = false;
    } else if (currentTab.value === 'dates') {
      currentTab.value = 'location';
    } else {
      currentTab.value = 'dates';
    }
  }
  function close() {
    emit('close');
    localModelValue.value = false;
  }
  function saveDatesAndClose() {
    if (range.value.start && range.value.end) {
      emit('save-dates', { from: range.value.start, to: range.value.end });
    }
    close();
  }
  function continueFromDates() {
    if (!range.value.start || !range.value.end) return;
    if (props.singleStep) {
      saveDatesAndClose();
    } else {
      emit('save-dates', { from: range.value.start, to: range.value.end });
      currentTab.value = 'guests';
    }
  }
  const submitLoading = ref(false);
  async function handleSubmit() {
    submitLoading.value = true;
    await props.submit();
    submitLoading.value = false;
    await nextTick(() => {
      close();
    });
  }
</script>

<template>
  <v-dialog
    v-model="localModelValue"
    transition="dialog-bottom-transition"
    :fullscreen="isMobileOrTablet"
    width="640px"
  >
    <div class="sticky top-0 z-50 border-b border-md3-outlineVariant bg-md3-surface">
      <header class="grid min-h-14 grid-cols-[40px_1fr_40px] items-center gap-2 px-3 py-2">
        <div class="flex justify-start">
          <v-btn
            v-if="!props.singleStep"
            :icon="mdiChevronLeft"
            variant="text"
            color="onSurfaceVariant"
            aria-label="Назад"
            @click="back"
          />
        </div>

        <h2 class="text-center text-base font-semibold leading-tight text-md3-onSurface">
          {{ stepTitle }}
        </h2>

        <v-btn
          :icon="mdiClose"
          variant="text"
          color="onSurfaceVariant"
          aria-label="Закрыть"
          @click="close"
        />
      </header>

      <div v-if="!props.singleStep" class="px-4 pb-3 pt-2">
        <v-tabs
          v-model="currentTab"
          grow
          hide-slider
          class="rounded-xl bg-md3-surfaceContainerLow"
        >
          <v-tab
            value="location"
            selected-class="bg-md3-primaryContainer text-md3-onPrimaryContainer"
            class="min-w-0 rounded-lg text-sm normal-case"
          >
            Направление
          </v-tab>
          <v-tab
            value="dates"
            selected-class="bg-md3-primaryContainer text-md3-onPrimaryContainer"
            class="min-w-0 rounded-lg text-sm normal-case"
          >
            Даты
          </v-tab>
          <v-tab
            value="guests"
            selected-class="bg-md3-primaryContainer text-md3-onPrimaryContainer"
            class="min-w-0 rounded-lg text-sm normal-case"
          >
            Гости
          </v-tab>
        </v-tabs>
      </div>
    </div>
    <div class="bg-md3-surface overflow-y-auto p-4 h-full">
      <v-tabs-window v-model="currentTab">
        <v-tabs-window-item
          v-if="!props.singleStep || props.startStep === 'location'"
          value="location"
        >
          <div class="mt-4 overflow-y-auto h-full">
            <BookingSearchLocation
              :cities="cities"
              :listing-types="listingTypes"
              @city-select="handleCitySelect"
              @listing-type-select="handleTypeSelect"
              @hotel-select="handleHotelSelect"
            />
          </div>
        </v-tabs-window-item>
        <v-tabs-window-item v-if="!props.singleStep || props.startStep === 'dates'" value="dates">
          <div class="p-2">
            <div v-if="!range.start && !range.end" class="header__dates dates mb-4">
              <h2 class="header__date">Заезд</h2>
              <p>Введите даты поездки чтобы увидеть цены</p>
            </div>
            <div v-else class="header__dates mb-4">
              <h2 class="header__date">
                {{ beautifyDate(range.start || new Date()) }} -
                {{ beautifyDate(range.end || new Date()) }}
              </h2>
              <p>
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
            <v-btn
              v-if="props.singleStep && showDatePicker"
              class="mt-4"
              block
              color="primary"
              @click="saveDatesAndClose"
              >Сохранить</v-btn
            >
          </div>
        </v-tabs-window-item>
        <v-tabs-window-item v-if="!props.singleStep || props.startStep === 'guests'" value="guests">
          <div class="p-2">
            <GuestSelectorPanel v-model:peaple-count="peapleCount" />
          </div>
        </v-tabs-window-item>
      </v-tabs-window>
    </div>

    <div
      v-if="currentTab === 'dates'"
      class="fixed bottom-0 left-0 right-0 z-40 px-2 py-4 bg-md3-surface border-t border-md3-outlineVariant"
    >
      <v-btn
        :disabled="!range.start || !range.end"
        block
        color="primary"
        @click="continueFromDates"
      >
        {{ props.singleStep ? 'Сохранить' : 'Продолжить' }}
      </v-btn>
    </div>
    <div
      v-if="currentTab === 'guests'"
      class="fixed bottom-0 left-0 right-0 z-40 px-2 py-4 bg-md3-surface border-t border-md3-outlineVariant"
    >
      <v-btn
        block
        color="primary"
        :loading="submitLoading"
        @click="!props.singleStep ? handleSubmit() : close()"
      >
        {{ !props.singleStep ? 'Найти жилье' : 'Сохранить' }}
      </v-btn>
    </div>
  </v-dialog>
</template>
