<script setup lang="ts">
  import {
    mdiAccountOutline,
    mdiAirplane,
    mdiArrowLeft,
    mdiCalendarMonthOutline,
    mdiClose,
    mdiFilterVariant,
    mdiTicketConfirmationOutline,
  } from '@mdi/js';
  import { storeToRefs } from 'pinia';
  import { useDisplay } from 'vuetify';
  import { formatLocalDate } from '#shared/booking/stayQuery';
  import { formatDays, numberToVariantsString } from '#shared/utils/wordForms';
  import {
    fareToRow,
    listItemToRow,
    useTourOrderStore,
    type TourBookingStep,
    type TourFlightFilters,
  } from '~/modules/Listing/features/tour-booking';
  import FlightFilters from './TourFlightFilters.vue';
  import TourFlightList from './TourFlightList.vue';
  import TourFlightOptions from './TourFlightOptions.vue';
  import TourGuestsForm from './TourGuestsForm.vue';
  import TourOrderResult from './TourOrderResult.vue';
  import { useTourBookingPage } from '../model/useTourBookingPage';

  const { width } = useDisplay();
  const paginationVisible = computed(() => {
    if (width.value < 450) return 3;
    if (width.value < 640) return 5;
    return 7;
  });

  const {
    cid,
    roomKey,
    departCityCid,
    stay,
    flightsStore,
    hotelName,
    roomName,
    departCityName,
    tourName,
    isLoading,
    hasError,
    backTo,
  } = useTourBookingPage();

  useSeoMeta({
    title: () =>
      hotelName.value
        ? `Бронирование тура — ${hotelName.value}`
        : roomName.value
          ? `Бронирование тура — ${roomName.value}`
          : 'Бронирование тура',
    ogTitle: () =>
      hotelName.value
        ? `Бронирование тура — ${hotelName.value}`
        : roomName.value
          ? `Бронирование тура — ${roomName.value}`
          : 'Бронирование тура',
    description: () =>
      hotelName.value
        ? `Бронирование тура в ${hotelName.value}: перелёт, тариф и оформление заявки в Аура Тур.`
        : 'Бронирование тура с перелётом в Аура Тур.',
    ogDescription: () =>
      hotelName.value
        ? `Бронирование тура в ${hotelName.value}: перелёт, тариф и оформление заявки в Аура Тур.`
        : 'Бронирование тура с перелётом в Аура Тур.',
  });
  const {
    filters,
    filterOptions,
    page,
    count,
    pageCount,
    flights,
    fares,
    faresLoading,
  } = storeToRefs(flightsStore);
  const tourOrder = useTourOrderStore();
  const { isMobile } = useDevice();
  const step = computed({
    get: () => tourOrder.step,
    set: (value: TourBookingStep) => {
      tourOrder.goTo(value);
    },
  });
  const filtersOpen = ref(false);
  const listAnchor = ref<HTMLElement | null>(null);
  const draftFilters = ref<TourFlightFilters>({ ...filters.value });
  const monthNames = [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
  ];
  const stayRange = computed(() => {
    const checkIn = stay.value.checkIn;
    const checkOut = stay.value.checkOut;

    if (!checkIn || !checkOut) {
      return '';
    }

    const sameMonth =
      checkIn.getFullYear() === checkOut.getFullYear() &&
      checkIn.getMonth() === checkOut.getMonth();

    if (sameMonth) {
      return `${checkIn.getDate()}–${checkOut.getDate()} ${monthNames[checkIn.getMonth()]}`;
    }

    const start = `${checkIn.getDate()} ${monthNames[checkIn.getMonth()]}`;
    const end = `${checkOut.getDate()} ${monthNames[checkOut.getMonth()]}`;
    const endYear =
      checkIn.getFullYear() === checkOut.getFullYear() ? '' : ` ${checkOut.getFullYear()}`;

    return `${start} — ${end}${endYear}`;
  });
  const nightsLabel = computed(() => {
    const nights = flights.value[0]?.nights;

    return nights ? formatDays(nights) : '';
  });
  const pagedRows = computed(() => flights.value.map(listItemToRow));
  const fareOptions = computed(() => fares.value.map(fareToRow));
  const itineraryRow = computed(() => {
    if (fareOptions.value.length) {
      return fareOptions.value[0] ?? null;
    }

    return pagedRows.value.find((row) => row.key === tourOrder.itineraryKey) ?? null;
  });
  const fareRow = computed(
    () => fareOptions.value.find((row) => row.key === tourOrder.fareKey) ?? null,
  );
  const basePrice = computed(() => filterOptions.value.priceMin || 0);
  const showFlightBoard = computed(
    () =>
      count.value > 0 ||
      filterOptions.value.priceMax > 0 ||
      filterOptions.value.departureCarriers.length > 0 ||
      filterOptions.value.arrivalCarriers.length > 0 ||
      filterOptions.value.departureAirports.length > 0 ||
      filterOptions.value.arrivalAirports.length > 0,
  );

  watch(
    filters,
    (value) => {
      draftFilters.value = { ...value };
    },
    { deep: true, immediate: true },
  );

  watch(
    () => {
      const checkIn = stay.value.checkIn;
      const checkOut = stay.value.checkOut;

      if (!cid.value || !roomKey.value || !departCityCid.value || !checkIn || !checkOut) {
        return '';
      }

      return [
        cid.value,
        roomKey.value,
        departCityCid.value,
        formatLocalDate(checkIn),
        formatLocalDate(checkOut),
        stay.value.adults,
        [...stay.value.childrenAges].sort((left, right) => left - right).join(','),
      ].join('|');
    },
    (key) => {
      if (!key || !cid.value || !roomKey.value || !departCityCid.value) {
        return;
      }

      const checkIn = stay.value.checkIn;
      const checkOut = stay.value.checkOut;

      if (!checkIn || !checkOut) {
        return;
      }

      tourOrder.syncSearch({
        hotelCid: cid.value,
        roomCategoryCid: roomKey.value,
        departCityCid: departCityCid.value,
        checkIn: formatLocalDate(checkIn),
        checkOut: formatLocalDate(checkOut),
        adults: stay.value.adults,
        childrenAges: [...stay.value.childrenAges],
      });
    },
    { immediate: true },
  );

  watch(page, () => {
    listAnchor.value?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  watch(
    () => tourOrder.itineraryKey,
    (key) => {
      if (key) {
        void flightsStore.loadFares(key);
      }
    },
  );

  watch([fareOptions, faresLoading], ([rows, loading]) => {
    if (loading || !tourOrder.itineraryKey) {
      return;
    }

    if (!rows.length) {
      return;
    }

    if (tourOrder.fareKey && !fareRow.value) {
      tourOrder.invalidateFare();
    }

    tourOrder.clampStep();
  });

  function applyFilters(next: TourFlightFilters) {
    void flightsStore.setFilters(next);
  }

  function resetFilters() {
    void flightsStore.resetFilters();
  }

  function chooseFlight(key: string) {
    tourOrder.chooseItinerary(key);
    void flightsStore.loadFares(key);
  }

  function selectFare(key: string) {
    const row = fareOptions.value.find((item) => item.key === key);
    const transfers = row?.tourPackage.transfers ?? [];

    tourOrder.chooseFare(key, {
      hasTransfers: transfers.length > 0,
      transferRequired: transfers.some((transfer) => transfer.required),
    });
  }

  function syncTourOrder() {
    const row = fareRow.value;
    const checkIn = stay.value.checkIn;
    const checkOut = stay.value.checkOut;

    if (!row || !cid.value || !roomKey.value || !departCityCid.value || !checkIn || !checkOut) {
      return;
    }

    const transferId = tourOrder.transferChoice ?? null;
    const transfer = row.tourPackage.transfers?.find((item) => item.id === transferId) ?? null;
    const flight = row.tourPackage.flight;

    tourOrder.prepare({
      packageKey: row.key,
      searchToken: row.tourPackage.searchToken ?? flightsStore.searchToken,
      abodeLine: row.tourPackage.abodeLine ?? flightsStore.abodeLine,
      transportationLine: row.tourPackage.transportationLine ?? null,
      hotelCid: cid.value,
      hotelName: hotelName.value || '',
      roomCategoryCid: roomKey.value,
      roomName: roomName.value || '',
      departCityCid: departCityCid.value,
      departCityName: departCityName.value || '',
      tourCid: row.tourPackage.tourCid,
      tourName: row.tourPackage.tourName || null,
      packetName: row.tourPackage.packetName || '',
      placing: row.tourPackage.placing || '',
      checkIn: formatLocalDate(checkIn),
      checkOut: formatLocalDate(checkOut),
      nights: row.tourPackage.nights,
      adults: stay.value.adults,
      childrenAges: stay.value.childrenAges,
      stayPrice: row.tourPackage.stayPrice,
      flightPrice: row.tourPackage.flightPrice,
      transferPrice: transfer?.price ?? 0,
      totalPrice: row.tourPackage.totalPrice + (transfer?.price ?? 0),
      confirmRequired: row.tourPackage.confirmRequired,
      flight: flight
        ? {
            id: flight.id,
            price: flight.price,
            placeClass: flight.placeClass,
            withBaggage: flight.withBaggage,
            refundable: flight.refundable,
            backWithBaggage: flight.backWithBaggage,
            backRefundable: flight.backRefundable,
            baggagePlaces: flight.baggagePlaces ?? null,
            services: [...flight.services],
            outbound: { ...flight.outbound },
            inbound: { ...flight.inbound },
          }
        : null,
      transfer: transfer
        ? {
            id: transfer.id,
            name: transfer.name,
            price: transfer.price,
            required: transfer.required,
            line: transfer.line || '',
          }
        : null,
      services: (row.tourPackage.services ?? []).map((service) => ({ ...service })),
      mealServices: (row.tourPackage.mealServices ?? []).map((service) => ({ ...service })),
    });
  }

  function openGuests() {
    if (!tourOrder.optionsReady) {
      return;
    }

    syncTourOrder();
    tourOrder.goTo('guests');
  }

  async function submitGuests() {
    syncTourOrder();
    await tourOrder.submitOrder();
  }

  let scrollTimer: ReturnType<typeof setTimeout> | undefined;

  watch(
    () => tourOrder.step,
    (value) => {
      const scrollTop = () => window.scrollTo(0, 0);

      scrollTop();
      nextTick(scrollTop);
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(scrollTop, 300);

      if (value === 'options' && tourOrder.itineraryKey) {
        void flightsStore.loadFares(tourOrder.itineraryKey);
      }

      if (value === 'guests') {
        syncTourOrder();
      }
    },
  );

  onUnmounted(() => clearTimeout(scrollTimer));
</script>

<template>
  <section class="wrapper pb-12 pt-6">
    <TourOrderResult v-if="step === 'result'" :back-to="backTo" />
    <template v-else>
      <v-btn
        class="mb-6 mt-6"
        :to="backTo"
        variant="outlined"
        :prepend-icon="mdiArrowLeft"
      >
        К отелю
      </v-btn>

      <div v-if="isLoading" class="flex min-h-60 flex-col items-center justify-center gap-4">
        <v-progress-circular indeterminate color="primary" size="48" />
        <p class="m-0 text-[15px] text-md3-onSurfaceVariant">Загрузка тура</p>
      </div>
      <v-alert v-else-if="hasError" type="error" variant="tonal" rounded="lg">
        Не удалось загрузить перелёты. Вернитесь к отелю и выберите номер ещё раз.
      </v-alert>
      <template v-else>
        <header>
          <h1 class="mb-2 mt-0 text-2xl font-semibold leading-tight text-md3-primary md:text-3xl">
            {{ hotelName || roomName || 'Бронирование тура' }}
          </h1>
          <p
            v-if="(hotelName && roomName) || tourName"
            class="mb-4 mt-0 text-base text-md3-onSurfaceVariant"
          >
            <span v-if="hotelName && roomName">{{ roomName }}</span>
            <span v-if="hotelName && roomName && tourName"> · </span>
            <span v-if="tourName">{{ tourName }}</span>
          </p>
          <div
            v-if="stayRange || nightsLabel || departCityName"
            class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-md3-onSurfaceVariant md:text-base"
          >
            <span v-if="stayRange || nightsLabel" class="inline-flex items-center gap-2">
              <v-icon :icon="mdiCalendarMonthOutline" size="20" />
              <span>
                <template v-if="stayRange">{{ stayRange }}</template>
                <template v-if="stayRange && nightsLabel">, </template>
                <template v-if="nightsLabel">{{ nightsLabel }}</template>
              </span>
            </span>
            <span v-if="departCityName" class="inline-flex items-center gap-2">
              <v-icon :icon="mdiAirplane" size="20" />
              Вылет из {{ departCityName }}
            </span>
          </div>
        </header>

        <v-tabs v-if="isMobile" v-model="step" class="mt-6" color="primary" grow>
          <v-tab value="flights" :prepend-icon="mdiAirplane">Перелёт</v-tab>
          <v-tab
            value="options"
            :prepend-icon="mdiTicketConfirmationOutline"
            :disabled="!tourOrder.flightChosen"
          >
            Опции
          </v-tab>
          <v-tab value="guests" :prepend-icon="mdiAccountOutline" :disabled="!tourOrder.optionsReady">
            Данные
          </v-tab>
        </v-tabs>
        <v-stepper v-else v-model="step" class="mt-6" flat hide-actions>
          <v-stepper-header>
            <v-stepper-item
              title="Перелёт"
              value="flights"
              :icon="mdiAirplane"
              :edit-icon="mdiAirplane"
              :complete-icon="mdiAirplane"
              :complete="tourOrder.flightChosen"
              editable
            />
            <v-divider />
            <v-stepper-item
              title="Опции"
              value="options"
              :icon="mdiTicketConfirmationOutline"
              :edit-icon="mdiTicketConfirmationOutline"
              :complete-icon="mdiTicketConfirmationOutline"
              :complete="tourOrder.optionsReady"
              :editable="tourOrder.flightChosen"
              :disabled="!tourOrder.flightChosen"
            />
            <v-divider />
            <v-stepper-item
              title="Данные"
              value="guests"
              :icon="mdiAccountOutline"
              :edit-icon="mdiAccountOutline"
              :complete-icon="mdiAccountOutline"
              :editable="tourOrder.optionsReady"
              :disabled="!tourOrder.optionsReady"
            />
          </v-stepper-header>
        </v-stepper>

        <div v-if="step === 'flights'">
          <div
            v-if="showFlightBoard"
            class="mt-5 grid grid-cols-1 gap-5 min-[900px]:grid-cols-[300px_minmax(0,1fr)]"
          >
            <div class="hidden min-[900px]:block">
              <FlightFilters
                :model-value="filters"
                :options="filterOptions"
                @update:model-value="applyFilters"
                @reset="resetFilters"
              />
            </div>
            <div class="flex min-w-0 flex-col gap-3">
              <div class="flex items-center justify-between gap-3">
                <p class="m-0 font-semibold text-md3-onSurfaceVariant">
                  Найдено {{ numberToVariantsString(count) }}
                </p>
                <v-btn
                  class="min-[900px]:hidden"
                  variant="tonal"
                  color="primary"
                  :prepend-icon="mdiFilterVariant"
                  @click="filtersOpen = true"
                >
                  Фильтры
                </v-btn>
              </div>
              <div ref="listAnchor" class="scroll-mt-24">
                <TourFlightList
                  :rows="pagedRows"
                  :base-price="basePrice"
                  :selected-key="tourOrder.itineraryKey"
                  @select="tourOrder.selectItinerary($event)"
                  @choose="chooseFlight"
                />
              </div>
              <v-pagination
                v-if="pageCount > 1"
                :model-value="page"
                :length="pageCount"
                :total-visible="paginationVisible"
                density="comfortable"
                color="primary"
                class="mt-1 max-w-full overflow-x-auto [&_.v-pagination__list]:flex-nowrap"
                @update:model-value="flightsStore.setPage($event)"
              />
              <button
                v-if="!pagedRows.length"
                type="button"
                class="cursor-pointer self-start border-0 bg-transparent p-0 text-[15px] font-semibold text-md3-primary"
                @click="resetFilters"
              >
                Сбросить фильтры
              </button>
            </div>
          </div>
          <p v-else class="m-0 mt-5 text-[15px] leading-6 text-md3-onSurfaceVariant">
            Для этого номера нет перелётов
          </p>
          <v-dialog
            v-model="filtersOpen"
            fullscreen
            transition="dialog-bottom-transition"
            content-class="min-[900px]:!hidden"
          >
            <v-card class="flex h-full flex-col bg-md3-surface">
              <v-toolbar color="surface" density="comfortable">
                <v-btn :icon="mdiClose" variant="text" @click="filtersOpen = false" />
                <v-toolbar-title>Фильтры</v-toolbar-title>
                <v-spacer />
                <v-btn variant="text" color="primary" @click="resetFilters">Сбросить</v-btn>
              </v-toolbar>
              <div class="flex-1 overflow-y-auto pb-28 pt-2">
                <FlightFilters
                  v-model="draftFilters"
                  :options="filterOptions"
                  @reset="resetFilters"
                />
              </div>
              <div
                class="fixed bottom-0 left-0 right-0 border-t border-md3-outlineVariant/40 bg-md3-surface p-4"
              >
                <v-btn
                  block
                  color="primary"
                  size="large"
                  @click="
                    applyFilters(draftFilters);
                    filtersOpen = false;
                  "
                >
                  Показать
                </v-btn>
              </div>
            </v-card>
          </v-dialog>
        </div>
      <div v-else-if="step === 'options'">
        <div v-if="faresLoading" class="mt-8 flex min-h-40 flex-col items-center justify-center gap-3">
          <v-progress-circular indeterminate color="primary" size="40" />
          <p class="m-0 text-sm text-md3-onSurfaceVariant">Загрузка тарифов</p>
        </div>
        <TourFlightOptions
          v-else
          :itinerary="itineraryRow"
          :fares="fareOptions"
          :selected-key="tourOrder.fareKey"
          :transfer-choice="tourOrder.transferChoice"
          @select="selectFare"
          @transfer="tourOrder.chooseTransfer($event)"
          @back="tourOrder.goTo('flights')"
          @continue="openGuests"
        />
      </div>
        <TourGuestsForm
          v-else-if="step === 'guests'"
          @back="tourOrder.goTo('options')"
          @submit="submitGuests"
        />
      </template>
    </template>
  </section>
</template>
