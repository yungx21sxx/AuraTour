<script setup lang="ts">
  import type { AleanDepartCityOption } from '#shared/types/dto/alean-tour-catalog.dto';
  import type { ICitySearchItem } from '#shared/types/response/search.response';
  import { mdiAirplane, mdiCheck, mdiMagnify } from '@mdi/js';

  interface Props {
    departCities: AleanDepartCityOption[];
    cities: ICitySearchItem[];
    selectedDepartCity: AleanDepartCityOption | null;
    selectedCity: ICitySearchItem | null;
    tourAllAbkhazia: boolean;
  }

  interface Emits {
    (e: 'departCitySelect', city: AleanDepartCityOption): void;
    (e: 'citySelect', city: ICitySearchItem): void;
    (e: 'allAbkhaziaSelect'): void;
    (e: 'destinationSelected'): void;
    (e: 'needDepartCity'): void;
  }

  const props = defineProps<Props>();
  const emit = defineEmits<Emits>();

  type Side = 'depart' | 'arrive';
  const activeSide = ref<Side>(props.selectedDepartCity ? 'arrive' : 'depart');
  const query = ref('');

  function ticketName(name: string) {
    return name.replace(/,\s*город$/i, '');
  }

  function includesQuery(name: string, rawQuery: string) {
    const normalizedQuery = rawQuery.trim().toLowerCase().replaceAll('ё', 'е');
    if (!normalizedQuery) return true;

    return name.toLowerCase().replaceAll('ё', 'е').includes(normalizedQuery);
  }

  const filteredDepartCities = computed(() =>
    props.departCities.filter((city) => includesQuery(city.name, query.value)),
  );

  const filteredCities = computed(() =>
    props.cities.filter((city) => includesQuery(city.cityName, query.value)),
  );

  const showAllAbkhazia = computed(() => includesQuery('Вся Абхазия', query.value));

  const departLabel = computed(() =>
    props.selectedDepartCity ? ticketName(props.selectedDepartCity.name) : 'Город вылета',
  );

  const arriveLabel = computed(() => {
    if (props.tourAllAbkhazia) return 'Вся Абхазия';
    if (props.selectedCity) return props.selectedCity.cityName;
    return 'Куда летим';
  });

  watch(activeSide, () => {
    query.value = '';
  });

  function openSide(side: Side) {
    if (side === 'arrive' && !props.selectedDepartCity) {
      emit('needDepartCity');
      return;
    }

    activeSide.value = side;
  }

  function selectDepartCity(city: AleanDepartCityOption) {
    emit('departCitySelect', city);
    activeSide.value = 'arrive';
  }

  function selectAllAbkhazia() {
    if (!props.selectedDepartCity) {
      activeSide.value = 'depart';
      emit('needDepartCity');
      return;
    }

    emit('allAbkhaziaSelect');
    emit('destinationSelected');
  }

  function selectCity(city: ICitySearchItem) {
    if (!props.selectedDepartCity) {
      activeSide.value = 'depart';
      emit('needDepartCity');
      return;
    }

    emit('citySelect', city);
    emit('destinationSelected');
  }
</script>

<template>
  <div class="flex h-full min-h-0 w-full min-w-0 flex-col gap-4">
    <div
      class="grid w-full shrink-0 grid-cols-[1fr_auto_1fr] items-center rounded-[18px] border border-md3-outlineVariant bg-md3-surfaceContainerLow px-2 py-4"
      aria-label="Маршрут"
    >
      <button
        type="button"
        class="min-w-0 rounded-xl px-2 py-1 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary"
        @click="openSide('depart')"
      >
        <p
          class="text-xs leading-tight"
          :class="activeSide === 'depart' ? 'text-md3-primary' : 'text-md3-onSurfaceVariant'"
        >
          Откуда
        </p>
        <p
          class="mt-1 truncate text-lg font-semibold leading-tight tracking-tight min-[641px]:text-[22px]"
          :class="
            activeSide === 'depart'
              ? 'text-md3-primary'
              : selectedDepartCity
                ? 'text-md3-onSurface'
                : 'font-medium text-md3-outline'
          "
        >
          {{ departLabel }}
        </p>
      </button>

      <div
        class="mx-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-md3-primaryContainer text-md3-primary"
        aria-hidden="true"
      >
        <v-icon :icon="mdiAirplane" size="20" />
      </div>

      <button
        type="button"
        class="min-w-0 rounded-xl px-2 py-1 text-right focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary"
        @click="openSide('arrive')"
      >
        <p
          class="text-xs leading-tight"
          :class="activeSide === 'arrive' ? 'text-md3-primary' : 'text-md3-onSurfaceVariant'"
        >
          Куда
        </p>
        <p
          class="mt-1 truncate text-lg font-semibold leading-tight tracking-tight min-[641px]:text-[22px]"
          :class="
            activeSide === 'arrive'
              ? 'text-md3-primary'
              : tourAllAbkhazia || selectedCity
                ? 'text-md3-onSurface'
                : 'font-medium text-md3-outline'
          "
        >
          {{ arriveLabel }}
        </p>
      </button>
    </div>

    <v-window
      v-model="activeSide"
      class="h-full min-h-0 w-full min-w-0 flex-1 [&_.v-window\_\_container]:h-full [&_.v-window\_\_container]:w-full"
      :touch="false"
    >
      <v-window-item value="depart" class="h-full w-full">
        <div class="flex h-full min-h-0 w-full flex-col gap-3">
          <v-text-field
            v-model="query"
            placeholder="Найти город вылета"
            :prepend-inner-icon="mdiMagnify"
            variant="outlined"
            hide-details
            clearable
            color="md3-primary"
            class="!flex-none w-full"
          />
          <div class="min-h-0 w-full flex-1 overflow-y-auto" role="listbox" aria-label="Города вылета">
            <button
              v-for="city in filteredDepartCities"
              :key="city.cid"
              type="button"
              role="option"
              class="flex w-full items-baseline justify-between gap-4 border-b border-md3-outlineVariant px-1 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-md3-primary"
              :aria-selected="selectedDepartCity?.cid === city.cid"
              @click="selectDepartCity(city)"
            >
              <span
                class="text-base font-medium leading-snug"
                :class="
                  selectedDepartCity?.cid === city.cid ? 'text-md3-primary' : 'text-md3-onSurface'
                "
              >
                {{ ticketName(city.name) }}
              </span>
              <v-icon
                v-if="selectedDepartCity?.cid === city.cid"
                :icon="mdiCheck"
                size="18"
                class="shrink-0 text-md3-primary"
              />
            </button>
            <p v-if="filteredDepartCities.length === 0" class="mt-4 text-sm text-md3-onSurfaceVariant">
              Такого города вылета нет
            </p>
          </div>
        </div>
      </v-window-item>

      <v-window-item value="arrive" class="h-full w-full">
        <div class="flex h-full min-h-0 w-full flex-col gap-3">
          <v-text-field
            v-model="query"
            placeholder="Найти город прилёта"
            :prepend-inner-icon="mdiMagnify"
            variant="outlined"
            hide-details
            clearable
            color="md3-primary"
            class="!flex-none w-full"
          />
          <div class="min-h-0 w-full flex-1 overflow-y-auto" role="listbox" aria-label="Куда летим">
            <button
              v-if="showAllAbkhazia"
              type="button"
              role="option"
              class="flex w-full items-baseline justify-between gap-4 border-b border-md3-outlineVariant px-1 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-md3-primary"
              :aria-selected="tourAllAbkhazia"
              @click="selectAllAbkhazia"
            >
              <span
                class="text-base font-medium leading-snug"
                :class="tourAllAbkhazia ? 'text-md3-primary' : 'text-md3-onSurface'"
              >
                Вся Абхазия
              </span>
              <span class="flex shrink-0 items-center gap-2">
                <span class="text-xs text-md3-onSurfaceVariant">все отели с перелётом</span>
                <v-icon
                  v-if="tourAllAbkhazia"
                  :icon="mdiCheck"
                  size="18"
                  class="text-md3-primary"
                />
              </span>
            </button>
            <button
              v-for="city in filteredCities"
              :key="city.id"
              type="button"
              role="option"
              class="flex w-full items-baseline justify-between gap-4 border-b border-md3-outlineVariant px-1 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-md3-primary"
              :aria-selected="!tourAllAbkhazia && selectedCity?.id === city.id"
              @click="selectCity(city)"
            >
              <span
                class="text-base font-medium leading-snug"
                :class="
                  !tourAllAbkhazia && selectedCity?.id === city.id
                    ? 'text-md3-primary'
                    : 'text-md3-onSurface'
                "
              >
                {{ city.cityName }}
              </span>
              <span class="flex shrink-0 items-center gap-2">
                <span class="text-xs text-md3-onSurfaceVariant">{{ city.regionName }}</span>
                <v-icon
                  v-if="!tourAllAbkhazia && selectedCity?.id === city.id"
                  :icon="mdiCheck"
                  size="18"
                  class="text-md3-primary"
                />
              </span>
            </button>
            <p
              v-if="!showAllAbkhazia && filteredCities.length === 0"
              class="mt-4 text-sm text-md3-onSurfaceVariant"
            >
              Такого города прилёта нет
            </p>
          </div>
        </div>
      </v-window-item>
    </v-window>
  </div>
</template>
