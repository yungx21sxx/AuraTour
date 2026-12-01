<script setup lang="ts">
      import { storeToRefs } from 'pinia';
  import { formatLocalDate } from '#shared/booking/stayQuery';
  import AppModal from '~/common/ui/base/AppModal.vue';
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
    pageSize,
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

  watch(
    () => tourOrder.step,
    (value) => {
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (value === 'options' && tourOrder.itineraryKey) {
        void flightsStore.loadFares(tourOrder.itineraryKey);
      }

      if (value === 'guests') {
        syncTourOrder();
      }
    },
  );
</script>

<template>
  <section class="wrapper pb-12 pt-6">
    <TourOrderResult v-if="step === 'result'" :back-to="backTo" />
    <template v-else>
      <UButton class="mb-6 mt-6" :to="backTo" variant="outline" color="primary">
        <template #leading>
          <UIcon name="i-lucide-arrow-left" class="size-5" />
        </template>
        К отелю
      </UButton>

      <div v-if="isLoading" class="flex min-h-60 flex-col items-center justify-center gap-4">
        <div class="h-10 w-10 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700" role="status" />
        <p class="m-0 text-[15px] text-secondary-500">Загрузка тура</p>
      </div>
      <UAlert
        v-else-if="hasError"
        color="error"
        variant="subtle"
        description="Не удалось загрузить перелёты. Вернитесь к отелю и выберите номер ещё раз."
      />
      <template v-else>
        <header>
          <h1 class="mb-2 mt-0 text-2xl font-semibold leading-tight text-primary-700 md:text-3xl">
            {{ hotelName || roomName || 'Бронирование тура' }}
          </h1>
          <p
            v-if="(hotelName && roomName) || tourName"
            class="mb-4 mt-0 text-base text-secondary-500"
          >
            <span v-if="hotelName && roomName">{{ roomName }}</span>
            <span v-if="hotelName && roomName && tourName"> · </span>
            <span v-if="tourName">{{ tourName }}</span>
          </p>
          <div
            v-if="stayRange || nightsLabel || departCityName"
            class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-secondary-500 md:text-base"
          >
            <span v-if="stayRange || nightsLabel" class="inline-flex items-center gap-2">
              <UIcon name="i-lucide-calendar" class="size-5" />
              <span>
                <template v-if="stayRange">{{ stayRange }}</template>
                <template v-if="stayRange && nightsLabel">, </template>
                <template v-if="nightsLabel">{{ nightsLabel }}</template>
              </span>
            </span>
            <span v-if="departCityName" class="inline-flex items-center gap-2">
              <UIcon name="i-lucide-plane" class="size-5" />
              Вылет из {{ departCityName }}
            </span>
          </div>
        </header>

        <div class="mt-6 flex gap-1">
          <UButton
            block
            size="sm"
            :variant="step === 'flights' ? 'soft' : 'ghost'"
            :color="step === 'flights' ? 'primary' : 'neutral'"
            @click="tourOrder.goTo('flights')"
          >
            <template #leading>
              <UIcon name="i-lucide-plane" class="size-[18px]" />
            </template>
            Перелёт
          </UButton>
          <UButton
            block
            size="sm"
            :variant="step === 'options' ? 'soft' : 'ghost'"
            :color="step === 'options' ? 'primary' : 'neutral'"
            :disabled="!tourOrder.flightChosen"
            @click="tourOrder.goTo('options')"
          >
            <template #leading>
              <UIcon name="i-lucide-ticket-check" class="size-[18px]" />
            </template>
            Опции
          </UButton>
          <UButton
            block
            size="sm"
            :variant="step === 'guests' ? 'soft' : 'ghost'"
            :color="step === 'guests' ? 'primary' : 'neutral'"
            :disabled="!tourOrder.optionsReady"
            @click="tourOrder.goTo('guests')"
          >
            <template #leading>
              <UIcon name="i-lucide-user" class="size-[18px]" />
            </template>
            Данные
          </UButton>
        </div>

        <div v-if="step === 'flights'">
          <div
            v-if="showFlightBoard"
            class="mt-5 grid grid-cols-1 gap-5 min-[900px]:grid-cols-[300px_minmax(0,1fr)]"
          >
            <div
              class="hidden h-fit flex-col gap-4 rounded-2xl border border-neutral-300/40 bg-neutral-50 p-5 min-[900px]:flex"
            >
              <div class="flex items-center justify-between gap-3">
                <h2 class="m-0 text-base font-semibold leading-6 text-secondary-900">Фильтры</h2>
                <button
                  type="button"
                  class="cursor-pointer border-0 bg-transparent p-0 text-sm font-medium text-primary-700"
                  @click="resetFilters"
                >
                  Сбросить
                </button>
              </div>
              <FlightFilters
                :model-value="filters"
                :options="filterOptions"
                @update:model-value="applyFilters"
              />
            </div>
            <div class="flex min-w-0 flex-col gap-3">
              <div class="flex items-center justify-between gap-3">
                <p class="m-0 font-semibold text-secondary-500">
                  Найдено {{ numberToVariantsString(count) }}
                </p>
                <UButton
                  class="min-[900px]:hidden"
                  color="primary"
                  variant="soft"
                  @click="filtersOpen = true"
                >
                  <template #leading>
                    <UIcon name="i-lucide-funnel" class="size-5" />
                  </template>
                  Фильтры
                </UButton>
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
              <UPagination
                v-if="pageCount > 1"
                :page="page"
                :total="count"
                :items-per-page="pageSize"
                :sibling-count="isMobile ? 0 : 1"
                show-edges
                size="sm"
                class="mt-1 justify-center"
                aria-label="Страницы рейсов"
                @update:page="flightsStore.setPage"
              />
              <button
                v-if="!pagedRows.length"
                type="button"
                class="cursor-pointer self-start border-0 bg-transparent p-0 text-[15px] font-semibold text-primary-700"
                @click="resetFilters"
              >
                Сбросить фильтры
              </button>
            </div>
          </div>
          <p v-else class="m-0 mt-5 text-[15px] leading-6 text-secondary-500">
            Для этого номера нет перелётов
          </p>
          <AppModal v-model:open="filtersOpen" title="Фильтры" modal-class="max-w-md">
            <template #header="{ close }">
              <div class="flex w-full items-center gap-2">
                <h2 class="m-0 flex-1 text-xl font-semibold text-secondary-900">Фильтры</h2>
                <UButton variant="ghost" color="primary" @click="resetFilters">Сбросить</UButton>
                <UButton color="neutral" variant="ghost" square aria-label="Закрыть" @click="close">
                  <UIcon name="i-lucide-x" class="size-5" />
                </UButton>
              </div>
            </template>
            <FlightFilters v-model="draftFilters" :options="filterOptions" />
            <template #footer>
              <UButton
                block
                color="primary"
                size="lg"
                @click="
                  applyFilters(draftFilters);
                  filtersOpen = false;
                "
              >
                Показать
              </UButton>
            </template>
          </AppModal>
        </div>
      <div v-else-if="step === 'options'">
        <div v-if="faresLoading" class="mt-8 flex min-h-40 flex-col items-center justify-center gap-3">
          <div class="h-10 w-10 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700" role="status" />
          <p class="m-0 text-sm text-secondary-500">Загрузка тарифов</p>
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
