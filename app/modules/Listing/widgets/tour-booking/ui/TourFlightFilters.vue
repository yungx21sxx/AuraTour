<script setup lang="ts">
  import type {
    TourBaggageFilter,
    TourDeparturePeriod,
    TourFlightFilterOptions,
    TourFlightFilters,
    TourFlightSort,
    TourRefundFilter,
  } from '~/modules/Listing/features/tour-booking';

  const filters = defineModel<TourFlightFilters>({ required: true });

  const props = defineProps<{
    options: TourFlightFilterOptions;
  }>();

  const emit = defineEmits<{
    reset: [];
  }>();

  const baggageOptions: Array<{ value: TourBaggageFilter; label: string }> = [
    { value: 'any', label: 'Не важно' },
    { value: 'included', label: 'Багаж включён' },
    { value: 'none', label: 'Без багажа' },
  ];

  const refundOptions: Array<{ value: TourRefundFilter; label: string }> = [
    { value: 'any', label: 'Не важно' },
    { value: 'refundable', label: 'Возвратный' },
    { value: 'nonrefundable', label: 'Невозвратный' },
  ];

  const periodOptions: Array<{ value: TourDeparturePeriod; label: string }> = [
    { value: 'morning', label: 'Утро, 05:00–11:59' },
    { value: 'day', label: 'День, 12:00–17:59' },
    { value: 'evening', label: 'Вечер и ночь, 18:00–04:59' },
  ];

  const sortOptions: Array<{ value: TourFlightSort; title: string }> = [
    { value: 'cheapest', title: 'Сначала дешевле' },
    { value: 'expensive', title: 'Сначала дороже' },
    { value: 'earliest', title: 'Ранний вылет' },
    { value: 'latest', title: 'Поздний вылет' },
  ];

  const showPrice = computed(() => props.options.priceMax > props.options.priceMin);
  const showDepartureCarriers = computed(() => props.options.departureCarriers.length > 0);
  const showArrivalCarriers = computed(() => props.options.arrivalCarriers.length > 0);
  const showDepartureAirports = computed(() => props.options.departureAirports.length > 1);
  const showArrivalAirports = computed(() => props.options.arrivalAirports.length > 1);
  const priceRange = computed(() => [filters.value.priceFrom, filters.value.priceTo]);

  function formatMoney(value: number) {
    return `${value.toLocaleString('ru-RU')} ₽`;
  }

  function toggleDepartureCarrier(carrier: string, selected: boolean | null) {
    filters.value = {
      ...filters.value,
      departureCarriers: selected
        ? [...filters.value.departureCarriers, carrier]
        : filters.value.departureCarriers.filter((item) => item !== carrier),
    };
  }

  function toggleArrivalCarrier(carrier: string, selected: boolean | null) {
    filters.value = {
      ...filters.value,
      arrivalCarriers: selected
        ? [...filters.value.arrivalCarriers, carrier]
        : filters.value.arrivalCarriers.filter((item) => item !== carrier),
    };
  }

  function toggleDepartureAirport(airport: string, selected: boolean | null) {
    filters.value = {
      ...filters.value,
      departureAirports: selected
        ? [...filters.value.departureAirports, airport]
        : filters.value.departureAirports.filter((item) => item !== airport),
    };
  }

  function toggleArrivalAirport(airport: string, selected: boolean | null) {
    filters.value = {
      ...filters.value,
      arrivalAirports: selected
        ? [...filters.value.arrivalAirports, airport]
        : filters.value.arrivalAirports.filter((item) => item !== airport),
    };
  }

  function togglePeriod(period: TourDeparturePeriod, selected: boolean | null) {
    filters.value = {
      ...filters.value,
      departurePeriods: selected
        ? [...filters.value.departurePeriods, period]
        : filters.value.departurePeriods.filter((item) => item !== period),
    };
  }

  function updatePrice(value: number[]) {
    const [priceFrom, priceTo] = value;

    if (priceFrom == null || priceTo == null) {
      return;
    }

    filters.value = {
      ...filters.value,
      priceFrom,
      priceTo,
    };
  }

  function updateSort(value: TourFlightSort | null) {
    if (!value) return;
    filters.value = { ...filters.value, sort: value };
  }

  function updateBaggage(value: TourBaggageFilter | null) {
    if (!value) return;
    filters.value = { ...filters.value, baggage: value };
  }

  function updateRefund(value: TourRefundFilter | null) {
    if (!value) return;
    filters.value = { ...filters.value, refund: value };
  }
</script>

<template>
  <aside
    class="flex flex-col h-fit gap-5 rounded-2xl border border-md3-outlineVariant/40 bg-md3-surface p-5"
  >
    <div class="flex items-center justify-between gap-3">
      <h2 class="m-0 text-base font-semibold leading-6 text-md3-onSurface">Фильтры</h2>
      <button
        type="button"
        class="cursor-pointer border-0 bg-transparent p-0 text-sm font-medium leading-5 text-md3-primary"
        @click="emit('reset')"
      >
        Сбросить
      </button>
    </div>

    <section class="flex min-w-0 flex-col gap-2">
      <p class="m-0 text-sm font-semibold leading-5 text-md3-onSurface">Сортировка</p>
      <v-select
        :model-value="filters.sort"
        :items="sortOptions"
        item-title="title"
        item-value="value"
        density="comfortable"
        variant="outlined"
        hide-details
        @update:model-value="updateSort"
      />
    </section>

    <section v-if="showPrice" class="flex min-w-0 flex-col gap-2">
      <p class="m-0 text-sm font-semibold leading-5 text-md3-onSurface">Цена тура</p>
      <p class="m-0 text-sm leading-5 text-md3-onSurfaceVariant">
        {{ formatMoney(filters.priceFrom) }} — {{ formatMoney(filters.priceTo) }}
      </p>
      <v-range-slider
        class="mx-1 mt-1"
        :model-value="priceRange"
        :min="options.priceMin"
        :max="options.priceMax"
        :step="1"
        color="primary"
        hide-details
        @update:model-value="updatePrice"
      />
    </section>

    <fieldset
      v-if="showDepartureCarriers"
      class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0"
    >
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-md3-onSurface">
        Авиакомпания туда
      </legend>
      <v-checkbox
        v-for="carrier of options.departureCarriers"
        :key="`out-${carrier}`"
        :model-value="filters.departureCarriers.includes(carrier)"
        :label="carrier"
        density="compact"
        hide-details
        color="primary"
        @update:model-value="toggleDepartureCarrier(carrier, $event)"
      />
    </fieldset>

    <fieldset
      v-if="showArrivalCarriers"
      class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0"
    >
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-md3-onSurface">
        Авиакомпания обратно
      </legend>
      <v-checkbox
        v-for="carrier of options.arrivalCarriers"
        :key="`in-${carrier}`"
        :model-value="filters.arrivalCarriers.includes(carrier)"
        :label="carrier"
        density="compact"
        hide-details
        color="primary"
        @update:model-value="toggleArrivalCarrier(carrier, $event)"
      />
    </fieldset>

    <fieldset class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-md3-onSurface">
        Багаж
      </legend>
      <v-radio-group
        :model-value="filters.baggage"
        hide-details
        color="primary"
        class="mt-0"
        @update:model-value="updateBaggage"
      >
        <v-radio
          v-for="option of baggageOptions"
          :key="option.value"
          :label="option.label"
          :value="option.value"
          density="compact"
        />
      </v-radio-group>
    </fieldset>

    <fieldset class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-md3-onSurface">
        Билет
      </legend>
      <v-radio-group
        :model-value="filters.refund"
        hide-details
        color="primary"
        class="mt-0"
        @update:model-value="updateRefund"
      >
        <v-radio
          v-for="option of refundOptions"
          :key="option.value"
          :label="option.label"
          :value="option.value"
          density="compact"
        />
      </v-radio-group>
    </fieldset>

    <fieldset class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-md3-onSurface">
        Вылет туда
      </legend>
      <v-checkbox
        v-for="option of periodOptions"
        :key="option.value"
        :model-value="filters.departurePeriods.includes(option.value)"
        :label="option.label"
        density="compact"
        hide-details
        color="primary"
        @update:model-value="togglePeriod(option.value, $event)"
      />
    </fieldset>

    <fieldset
      v-if="showDepartureAirports"
      class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0"
    >
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-md3-onSurface">
        Аэропорт вылета
      </legend>
      <v-checkbox
        v-for="airport of options.departureAirports"
        :key="airport"
        :model-value="filters.departureAirports.includes(airport)"
        :label="airport"
        density="compact"
        hide-details
        color="primary"
        @update:model-value="toggleDepartureAirport(airport, $event)"
      />
    </fieldset>

    <fieldset v-if="showArrivalAirports" class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-md3-onSurface">
        Аэропорт прилёта
      </legend>
      <v-checkbox
        v-for="airport of options.arrivalAirports"
        :key="airport"
        :model-value="filters.arrivalAirports.includes(airport)"
        :label="airport"
        density="compact"
        hide-details
        color="primary"
        @update:model-value="toggleArrivalAirport(airport, $event)"
      />
    </fieldset>
  </aside>
</template>
