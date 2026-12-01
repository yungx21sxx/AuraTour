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

  const sortOptions = [
    { value: 'cheapest', label: 'Сначала дешевле' },
    { value: 'expensive', label: 'Сначала дороже' },
    { value: 'earliest', label: 'Ранний вылет' },
    { value: 'latest', label: 'Поздний вылет' },
  ];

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

  const showPrice = computed(() => props.options.priceMax > props.options.priceMin);
  const showDepartureCarriers = computed(() => props.options.departureCarriers.length > 0);
  const showArrivalCarriers = computed(() => props.options.arrivalCarriers.length > 0);
  const showDepartureAirports = computed(() => props.options.departureAirports.length > 1);
  const showArrivalAirports = computed(() => props.options.arrivalAirports.length > 1);

  function toggleDepartureCarrier(carrier: string, selected: boolean) {
    filters.value = {
      ...filters.value,
      departureCarriers: selected
        ? [...filters.value.departureCarriers, carrier]
        : filters.value.departureCarriers.filter((item) => item !== carrier),
    };
  }

  function toggleArrivalCarrier(carrier: string, selected: boolean) {
    filters.value = {
      ...filters.value,
      arrivalCarriers: selected
        ? [...filters.value.arrivalCarriers, carrier]
        : filters.value.arrivalCarriers.filter((item) => item !== carrier),
    };
  }

  function toggleDepartureAirport(airport: string, selected: boolean) {
    filters.value = {
      ...filters.value,
      departureAirports: selected
        ? [...filters.value.departureAirports, airport]
        : filters.value.departureAirports.filter((item) => item !== airport),
    };
  }

  function toggleArrivalAirport(airport: string, selected: boolean) {
    filters.value = {
      ...filters.value,
      arrivalAirports: selected
        ? [...filters.value.arrivalAirports, airport]
        : filters.value.arrivalAirports.filter((item) => item !== airport),
    };
  }

  function togglePeriod(period: TourDeparturePeriod, selected: boolean) {
    filters.value = {
      ...filters.value,
      departurePeriods: selected
        ? [...filters.value.departurePeriods, period]
        : filters.value.departurePeriods.filter((item) => item !== period),
    };
  }

  const priceInputsValues = computed<[number, number]>({
    get() {
      return [filters.value.priceFrom, filters.value.priceTo];
    },
    set(value) {
      filters.value = {
        ...filters.value,
        priceFrom: Number(value[0]),
        priceTo: Number(value[1]),
      };
    },
  });
</script>

<template>
  <div class="flex flex-col gap-5">
    <section class="flex min-w-0 flex-col gap-2">
      <p class="m-0 text-sm font-semibold leading-5 text-secondary-900">Сортировка</p>
      <USelect v-model="filters.sort" :items="sortOptions" value-key="value" label-key="label" />
    </section>

    <section v-if="showPrice" class="flex min-w-0 flex-col gap-3">
      <p class="m-0 text-sm font-semibold leading-5 text-secondary-900">Цена тура</p>
      <div class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
        <UInput
          :model-value="priceInputsValues[0]"
          type="number"
          aria-label="Минимальная цена"
          :min="options.priceMin"
          :max="options.priceMax"
          @update:model-value="priceInputsValues = [Number($event), priceInputsValues[1]]"
        />
        <span class="text-sm text-secondary-400" aria-hidden="true">—</span>
        <UInput
          :model-value="priceInputsValues[1]"
          type="number"
          aria-label="Максимальная цена"
          :min="options.priceMin"
          :max="options.priceMax"
          @update:model-value="priceInputsValues = [priceInputsValues[0], Number($event)]"
        />
      </div>
      <USlider
        v-model="priceInputsValues"
        :min="options.priceMin"
        :max="options.priceMax"
        :step="1"
        color="primary"
        size="sm"
        class="px-2"
        aria-label="Диапазон цены"
      />
    </section>

    <fieldset v-if="showDepartureCarriers" class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-secondary-900">
        Авиакомпания туда
      </legend>
      <UCheckbox
        v-for="carrier of options.departureCarriers"
        :key="`out-${carrier}`"
        :model-value="filters.departureCarriers.includes(carrier)"
        :label="carrier"
        color="primary"
        @update:model-value="toggleDepartureCarrier(carrier, Boolean($event))"
      />
    </fieldset>

    <fieldset v-if="showArrivalCarriers" class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-secondary-900">
        Авиакомпания обратно
      </legend>
      <UCheckbox
        v-for="carrier of options.arrivalCarriers"
        :key="`in-${carrier}`"
        :model-value="filters.arrivalCarriers.includes(carrier)"
        :label="carrier"
        color="primary"
        @update:model-value="toggleArrivalCarrier(carrier, Boolean($event))"
      />
    </fieldset>

    <fieldset class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-secondary-900">
        Багаж
      </legend>
      <URadioGroup v-model="filters.baggage" :items="baggageOptions" value-key="value" label-key="label" color="primary" />
    </fieldset>

    <fieldset class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-secondary-900">
        Билет
      </legend>
      <URadioGroup v-model="filters.refund" :items="refundOptions" value-key="value" label-key="label" color="primary" />
    </fieldset>

    <fieldset class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-secondary-900">
        Вылет туда
      </legend>
      <UCheckbox
        v-for="option of periodOptions"
        :key="option.value"
        :model-value="filters.departurePeriods.includes(option.value)"
        :label="option.label"
        color="primary"
        @update:model-value="togglePeriod(option.value, Boolean($event))"
      />
    </fieldset>

    <fieldset v-if="showDepartureAirports" class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-secondary-900">
        Аэропорт вылета
      </legend>
      <UCheckbox
        v-for="airport of options.departureAirports"
        :key="airport"
        :model-value="filters.departureAirports.includes(airport)"
        :label="airport"
        color="primary"
        @update:model-value="toggleDepartureAirport(airport, Boolean($event))"
      />
    </fieldset>

    <fieldset v-if="showArrivalAirports" class="m-0 flex min-w-0 flex-col gap-1 border-0 p-0">
      <legend class="mb-2 float-none w-full p-0 text-sm font-semibold leading-5 text-secondary-900">
        Аэропорт прилёта
      </legend>
      <UCheckbox
        v-for="airport of options.arrivalAirports"
        :key="airport"
        :model-value="filters.arrivalAirports.includes(airport)"
        :label="airport"
        color="primary"
        @update:model-value="toggleArrivalAirport(airport, Boolean($event))"
      />
    </fieldset>
  </div>
</template>