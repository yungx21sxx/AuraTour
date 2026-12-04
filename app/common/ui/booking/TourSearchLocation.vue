<script setup lang="ts">
import type { AleanDepartCityOption } from '#shared/types/dto/alean-tour-catalog.dto'
import type { ICitySearchItem } from '#shared/types/response/search.response'

interface Props {
  departCities: AleanDepartCityOption[]
  cities: ICitySearchItem[]
  selectedDepartCity: AleanDepartCityOption | null
  selectedCity: ICitySearchItem | null
  tourAllAbkhazia: boolean
}

interface Emits {
  (e: 'departCitySelect', city: AleanDepartCityOption): void
  (e: 'citySelect', city: ICitySearchItem): void
  (e: 'allAbkhaziaSelect'): void
  (e: 'destinationSelected'): void
  (e: 'needDepartCity'): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

type Side = 'depart' | 'arrive'
const activeSide = ref<Side>(props.selectedDepartCity ? 'arrive' : 'depart')
const query = ref('')
const departWarningSent = ref(false)

watch(
  () => props.selectedDepartCity,
  (city) => {
    if (city)
      departWarningSent.value = false
  }
)

function ticketName(name: string) {
  return name.replace(/,\s*город$/i, '')
}

function includesQuery(name: string, rawQuery: string) {
  const normalizedQuery = rawQuery.trim().toLowerCase().replaceAll('ё', 'е')
  if (!normalizedQuery)
    return true

  return name.toLowerCase().replaceAll('ё', 'е').includes(normalizedQuery)
}

const filteredDepartCities = computed(() =>
  props.departCities.filter(city => includesQuery(city.name, query.value))
)

const filteredCities = computed(() =>
  props.cities.filter(city => includesQuery(city.cityName, query.value))
)

const showAllAbkhazia = computed(() => includesQuery('Вся Абхазия', query.value))

const departLabel = computed(() =>
  props.selectedDepartCity
    ? ticketName(props.selectedDepartCity.name)
    : 'Город вылета'
)

const arriveLabel = computed(() => {
  if (props.tourAllAbkhazia)
    return 'Вся Абхазия'
  if (props.selectedCity)
    return props.selectedCity.cityName
  return 'Куда летим'
})

watch(activeSide, () => {
  query.value = ''
})

function askForDepartCity() {
  activeSide.value = 'depart'
  if (departWarningSent.value)
    return
  departWarningSent.value = true
  emit('needDepartCity')
}

function openSide(side: Side) {
  if (side === 'arrive' && !props.selectedDepartCity) {
    askForDepartCity()
    return
  }

  activeSide.value = side
}

function selectDepartCity(city: AleanDepartCityOption) {
  emit('departCitySelect', city)
  activeSide.value = 'arrive'
}

function selectAllAbkhazia() {
  if (!props.selectedDepartCity) {
    askForDepartCity()
    return
  }

  emit('allAbkhaziaSelect')
  emit('destinationSelected')
}

function selectCity(city: ICitySearchItem) {
  if (!props.selectedDepartCity) {
    askForDepartCity()
    return
  }

  emit('citySelect', city)
  emit('destinationSelected')
}
</script>

<template>
  <div class="flex h-full min-h-0 w-full min-w-0 flex-col gap-4">
    <div
      class="grid w-full shrink-0 grid-cols-[1fr_auto_1fr] items-center rounded-[18px] border border-neutral-300 bg-neutral-50 px-2 py-4"
      aria-label="Маршрут"
    >
      <button
        type="button"
        class="min-w-0 rounded-xl px-2 py-1 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
        @click="openSide('depart')"
      >
        <p
          class="text-xs leading-tight"
          :class="activeSide === 'depart' ? 'text-primary-700' : 'text-secondary-500'"
        >
          Откуда
        </p>
        <p
          class="mt-1 truncate text-lg font-semibold leading-tight tracking-tight min-[641px]:text-[22px]"
          :class="
            activeSide === 'depart'
              ? 'text-primary-700'
              : selectedDepartCity
                ? 'text-secondary-900'
                : 'font-medium text-secondary-400'
          "
        >
          {{ departLabel }}
        </p>
      </button>

      <div
        class="mx-3 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-100 text-primary-700"
        aria-hidden="true"
      >
        <UIcon name="i-lucide-plane" class="size-5" />
      </div>

      <button
        type="button"
        class="min-w-0 rounded-xl px-2 py-1 text-right focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
        @click="openSide('arrive')"
      >
        <p
          class="text-xs leading-tight"
          :class="activeSide === 'arrive' ? 'text-primary-700' : 'text-secondary-500'"
        >
          Куда
        </p>
        <p
          class="mt-1 truncate text-lg font-semibold leading-tight tracking-tight min-[641px]:text-[22px]"
          :class="
            activeSide === 'arrive'
              ? 'text-primary-700'
              : tourAllAbkhazia || selectedCity
                ? 'text-secondary-900'
                : 'font-medium text-secondary-400'
          "
        >
          {{ arriveLabel }}
        </p>
      </button>
    </div>

    <div class="h-full min-h-0 w-full min-w-0 flex-1">
      <div v-show="activeSide === 'depart'" class="h-full w-full">
        <div class="flex h-full min-h-0 w-full flex-col gap-3">
          <UInput
            v-model="query"
            placeholder="Найти город вылета"
            class="!flex-none w-full"
            :ui="{
          root: 'w-full',
          base: 'h-11 rounded-full bg-neutral-50 ps-11 text-sm ring-neutral-300 placeholder:text-secondary-400 hover:bg-white focus-visible:bg-white focus-visible:ring-primary-700',
          leading: 'ps-4',
          trailing: 'pe-1.5'
        }"
          >
            <template #leading>
              <UIcon name="i-lucide-search" class="size-[18px] text-primary-700" />
            </template>
          </UInput>
          <div class="min-h-0 w-full flex-1 overflow-y-auto" role="listbox" aria-label="Города вылета">
            <button
              v-for="city in filteredDepartCities"
              :key="city.cid"
              type="button"
              role="option"
              class="flex w-full items-baseline justify-between gap-4 border-b border-neutral-300 px-1 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700"
              :aria-selected="selectedDepartCity?.cid === city.cid"
              @click="selectDepartCity(city)"
            >
              <span
                class="text-base font-medium leading-snug"
                :class="
                  selectedDepartCity?.cid === city.cid ? 'text-primary-700' : 'text-secondary-900'
                "
              >
                {{ ticketName(city.name) }}
              </span>
              <UIcon
                v-if="selectedDepartCity?.cid === city.cid"
                name="i-lucide-check"
                class="size-[18px] shrink-0 text-primary-700"
              />
            </button>
            <p v-if="filteredDepartCities.length === 0" class="mt-4 text-sm text-secondary-500">
              Такого города вылета нет
            </p>
          </div>
        </div>
      </div>

      <div v-show="activeSide === 'arrive'" class="h-full w-full">
        <div class="flex h-full min-h-0 w-full flex-col gap-3">
          <UInput
            v-model="query"
            placeholder="Найти город прилёта"
            class="!flex-none w-full"
            :ui="{
          root: 'w-full',
          base: 'h-11 rounded-full bg-neutral-50 ps-11 text-sm ring-neutral-300 placeholder:text-secondary-400 hover:bg-white focus-visible:bg-white focus-visible:ring-primary-700',
          leading: 'ps-4',
          trailing: 'pe-1.5'
        }"
          >
            <template #leading>
              <UIcon name="i-lucide-search" class="size-[18px] text-primary-700" />
            </template>
          </UInput>
          <div class="min-h-0 w-full flex-1 overflow-y-auto" role="listbox" aria-label="Куда летим">
            <button
              v-if="showAllAbkhazia"
              type="button"
              role="option"
              class="mb-2 mt-2 flex w-full items-center gap-2 rounded-xl border border-solid border-primary-700 px-4 py-3 text-sm font-semibold text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
              :aria-selected="tourAllAbkhazia"
              @click="selectAllAbkhazia"
            >
              <UIcon v-if="tourAllAbkhazia" name="i-lucide-check" class="size-[18px] shrink-0" />
              <span>{{ tourAllAbkhazia ? 'Выбрана вся Абхазия' : 'Смотреть для всей Абхазии' }}</span>
            </button>
            <button
              v-for="city in filteredCities"
              :key="city.id"
              type="button"
              role="option"
              class="flex w-full items-baseline justify-between gap-4 border-b border-neutral-300 px-1 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-700"
              :aria-selected="!tourAllAbkhazia && selectedCity?.id === city.id"
              @click="selectCity(city)"
            >
              <span
                class="text-base font-medium leading-snug"
                :class="
                  !tourAllAbkhazia && selectedCity?.id === city.id
                    ? 'text-primary-700'
                    : 'text-secondary-900'
                "
              >
                {{ city.cityName }}
              </span>
              <span class="flex shrink-0 items-center gap-2">
                <span class="text-xs text-secondary-500">{{ city.regionName }}</span>
                <UIcon
                  v-if="!tourAllAbkhazia && selectedCity?.id === city.id"
                  name="i-lucide-check"
                  class="size-[18px] text-primary-700"
                />
              </span>
            </button>
            <p
              v-if="!showAllAbkhazia && filteredCities.length === 0"
              class="mt-4 text-sm text-secondary-500"
            >
              Такого города прилёта нет
            </p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
