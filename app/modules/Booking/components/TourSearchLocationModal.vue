<script setup lang="ts">
  import type { AleanDepartCityOption } from '#shared/types/dto/alean-tour-catalog.dto';
  import type { ICitySearchItem } from '#shared/types/response/search.response';
      import TourSearchLocation from '~/common/ui/booking/TourSearchLocation.vue';
  import AppModal from '~/common/ui/base/AppModal.vue';

  interface Props {
    modelValue: boolean;
    departCities: AleanDepartCityOption[];
    cities: ICitySearchItem[];
    selectedDepartCity: AleanDepartCityOption | null;
    selectedCity: ICitySearchItem | null;
    tourAllAbkhazia: boolean;
  }

  interface Emits {
    (e: 'update:modelValue', value: boolean): void;
    (e: 'selectDepartCity', city: AleanDepartCityOption): void;
    (e: 'selectCity', city: ICitySearchItem): void;
    (e: 'selectAllAbkhazia'): void;
    (e: 'needDepartCity'): void;
  }

  const props = defineProps<Props>();
  const emit = defineEmits<Emits>();

  const isOpen = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value),
  });

  function close() {
    isOpen.value = false;
  }

  function handleDepartCitySelect(city: AleanDepartCityOption) {
    emit('selectDepartCity', city);
  }

  function handleCitySelect(city: ICitySearchItem) {
    emit('selectCity', city);
  }

  function handleAllAbkhaziaSelect() {
    emit('selectAllAbkhazia');
  }

  function handleNeedDepartCity() {
    emit('needDepartCity');
  }

  function handleDestinationSelected() {
    close();
  }
</script>

<template>
  <AppModal
    v-model:open="isOpen"
    title="Маршрут"
    description="Сначала вылет, потом куда прилетаем"
    modal-class="max-w-[720px]"
  >
    <div class="max-h-[70vh] w-full min-w-0 overflow-y-auto">
      <TourSearchLocation
        class="w-full min-w-0"
        :depart-cities="departCities"
        :cities="cities"
        :selected-depart-city="selectedDepartCity"
        :selected-city="selectedCity"
        :tour-all-abkhazia="tourAllAbkhazia"
        @depart-city-select="handleDepartCitySelect"
        @city-select="handleCitySelect"
        @all-abkhazia-select="handleAllAbkhaziaSelect"
        @need-depart-city="handleNeedDepartCity"
        @destination-selected="handleDestinationSelected"
      />
    </div>
  </AppModal>
</template>