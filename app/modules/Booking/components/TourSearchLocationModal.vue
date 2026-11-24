<script setup lang="ts">
  import type { AleanDepartCityOption } from '#shared/types/dto/alean-tour-catalog.dto';
  import type { ICitySearchItem } from '#shared/types/response/search.response';
  import { mdiArrowLeftCircleOutline } from '@mdi/js';
  import TourSearchLocation from '~/common/ui/booking/TourSearchLocation.vue';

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

  const { isMobileOrTablet } = useDevice();

  const localModelValue = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value),
  });

  function close() {
    localModelValue.value = false;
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
  <v-dialog v-model="localModelValue" :fullscreen="isMobileOrTablet" width="720px">
    <v-card
      :class="[
        'modal',
        {
          modal_desktop: !isMobileOrTablet,
          'h-full': isMobileOrTablet,
        },
      ]"
    >
      <v-card-item>
        <div class="modal__header">
          <v-btn :icon="mdiArrowLeftCircleOutline" variant="tonal" @click="close" />
          <div>
            <h3 class="font-bold">Маршрут</h3>
            <p class="text-sm text-md3-onSurfaceVariant">Сначала вылет, потом куда прилетаем</p>
          </div>
        </div>

        <div class="modal__content w-full min-w-0">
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
      </v-card-item>
    </v-card>
  </v-dialog>
</template>

<style scoped lang="scss">
  .modal__header {
    display: flex;
    align-items: center;
    gap: 32px;
    margin-bottom: 32px;
  }

  .modal__content {
    overflow-y: auto;
    scrollbar-width: thin;

    &::-webkit-scrollbar {
      width: 6px;
    }

    &::-webkit-scrollbar-track {
      border-radius: 10px;
    }

    &::-webkit-scrollbar-thumb {
      border-radius: 10px;
    }
  }

  .modal_desktop {
    .modal__content {
      height: 560px;
    }
  }
</style>
