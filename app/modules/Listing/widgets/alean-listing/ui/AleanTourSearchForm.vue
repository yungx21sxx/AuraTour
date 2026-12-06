<script setup lang="ts">
import type { AleanTourAvailabilityResponse } from '#shared/types/dto/alean-tour-availability.dto'
import type { AleanDepartCityOption } from '#shared/types/dto/alean-tour-catalog.dto'
import { formatLocalDate } from '#shared/booking/stayQuery'
import { apiFetch } from '~/common/api/client'
import useSearch from '~/common/stores/useSearchInitData'
import { useListingPageContext } from '~/modules/Listing/features/listing-session'

const props = defineProps<{
  hotelCid: string
}>()

const route = useRoute()
const router = useRouter()
const { stay, availability, quote } = useListingPageContext()
const { departCities, loadSearchData } = useSearch()

const selectedDepartCity = ref<AleanDepartCityOption | null>(null)
const searching = ref(false)
const searchError = ref<string | null>(null)
const toursNotFound = ref(false)
const modeWasSwitched = ref(false)
const rememberedCid = ref<string | null>(null)

const isTourMode = computed(() => availability.mode.value === 'tour')
const isTourLoading = availability.isLoading
const hasTourResolved = availability.hasResolved
const isTourPending = computed(
  () =>
    Boolean(stay.value.checkIn && stay.value.checkOut)
    && (isTourLoading.value || !hasTourResolved.value)
)
const hasTourOffers = computed(
  () => quote.value?.source === 'ALEAN' && quote.value.mode === 'tour' && quote.value.hasOffers
)

const departCityItems = computed(() =>
  departCities.value.map(city => ({ label: city.name, value: city.cid }))
)

const selectedDepartCid = computed({
  get: () => selectedDepartCity.value?.cid ?? undefined,
  set: (cid: string | undefined) => {
    selectedDepartCity.value = cid
      ? (departCities.value.find(item => item.cid === cid) ?? null)
      : null
  }
})

function queryDepartCid() {
  const cid = Array.isArray(route.query.departCityCid)
    ? route.query.departCityCid[0]
    : route.query.departCityCid
  const text = cid?.toString().trim()
  return text || null
}

function rememberCity(departCityCid: string) {
  rememberedCid.value = departCityCid
  modeWasSwitched.value = true
}

function applyCity(cid: string | null) {
  if (!cid)
    return
  const city = departCities.value.find(item => item.cid === cid)
  if (city)
    selectedDepartCity.value = city
}

function syncSelectedFromQuery() {
  const fromQuery = queryDepartCid()

  if (fromQuery) {
    applyCity(fromQuery)
    rememberCity(fromQuery)
    return
  }

  applyCity(rememberedCid.value ?? selectedDepartCity.value?.cid ?? null)
}

onMounted(() => {
  void loadSearchData().then(syncSelectedFromQuery)
})

watch(
  () => route.query.departCityCid,
  () => {
    syncSelectedFromQuery()
    toursNotFound.value = false
    searchError.value = null
  }
)

watch(departCities, syncSelectedFromQuery)

watch(
  () => [
    stay.value.checkIn,
    stay.value.checkOut,
    stay.value.adults,
    stay.value.childrenAges
  ],
  () => {
    toursNotFound.value = false
    searchError.value = null
  }
)

function hasTourPackages(response: AleanTourAvailabilityResponse) {
  return response.rooms.some(room => room.packages.length > 0)
}

async function findTours() {
  const city = selectedDepartCity.value
  if (!city || !stay.value.checkIn || !stay.value.checkOut || searching.value) {
    return
  }

  searching.value = true
  toursNotFound.value = false
  searchError.value = null

  try {
    const response = await apiFetch<AleanTourAvailabilityResponse>(
      '/api/alean/tour-availability',
      {
        method: 'POST',
        body: {
          hotelCID: props.hotelCid,
          departCityCid: city.cid,
          checkInDate: formatLocalDate(stay.value.checkIn),
          checkOutDate: formatLocalDate(stay.value.checkOut),
          adults: stay.value.adults,
          childrenAges: stay.value.childrenAges
        }
      }
    )

    if (!response || !hasTourPackages(response)) {
      toursNotFound.value = true
      return
    }

    rememberCity(city.cid)
    await router.replace({
      query: {
        ...route.query,
        departCityCid: city.cid
      }
    })
  } catch {
    searchError.value = 'Не удалось найти туры. Попробуйте ещё раз.'
  } finally {
    searching.value = false
  }
}

async function backToStay() {
  if (selectedDepartCity.value)
    rememberCity(selectedDepartCity.value.cid)
  const query = { ...route.query }
  delete query.departCityCid
  delete query.tourCid
  toursNotFound.value = false
  searchError.value = null
  await router.replace({ query })
}

async function returnToTours() {
  const city = selectedDepartCity.value
  if (!city || searching.value)
    return

  rememberCity(city.cid)
  await router.replace({
    query: {
      ...route.query,
      departCityCid: city.cid
    }
  })
}
</script>

<template>
  <section
    class="mb-6 rounded-2xl p-4 sm:p-5"
    :class="isTourMode ? 'bg-primary-100/40 ring-1 ring-primary-700/30' : 'bg-neutral-50'"
    aria-label="Поиск туров"
  >
    <template v-if="isTourMode">
      <UAlert
        v-if="hasTourOffers"
        color="success"
        variant="subtle"
        :description="`Туры найдены. Ниже пакеты с перелётом${selectedDepartCity ? ` из ${selectedDepartCity.name}` : ''}.`"
      />
      <UAlert
        v-else-if="isTourPending"
        color="primary"
        variant="subtle"
        icon="i-lucide-loader-circle"
        description="Ищем туры с перелётом. Это займёт несколько секунд."
      />
      <UAlert
        v-else
        color="warning"
        variant="subtle"
        description="Туры на эти параметры не найдены. Ниже обычные варианты проживания."
      />
      <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <UFormField label="Город вылета" class="min-w-0 flex-1">
          <UInputMenu
            v-model="selectedDepartCid"
            :items="departCityItems"
            value-key="value"
            label-key="label"
            placeholder="Начните вводить город"
            class="w-full"
            :disabled="searching || isTourPending"
          />
        </UFormField>
        <div class="flex shrink-0 flex-col gap-2 sm:flex-row">
          <UButton
            color="primary"
            class="h-12 rounded-xl px-5 text-sm font-semibold"
            :loading="searching || isTourPending"
            :disabled="!selectedDepartCity || searching || isTourPending"
            @click="findTours"
          >
            Обновить
          </UButton>
          <UButton
            variant="outline"
            color="primary"
            class="h-12 rounded-xl px-5 text-sm font-semibold"
            :disabled="searching"
            @click="backToStay"
          >
            К проживанию
          </UButton>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="mb-4">
        <h3 class="m-0 text-base font-semibold leading-6 text-secondary-900 sm:text-lg">
          Нужен тур с перелётом?
        </h3>
        <p class="mb-0 mt-1 text-sm leading-5 text-secondary-500">
          <template v-if="modeWasSwitched">
            Сейчас проживание. Город вылета сохранён — можно сразу вернуться к турам.
          </template>
          <template v-else>
            Сейчас показаны только номера. Выберите город вылета — переключим список на пакеты.
          </template>
        </p>
      </div>
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start">
        <UFormField label="Город вылета" class="min-w-0 flex-1">
          <UInputMenu
            v-model="selectedDepartCid"
            :items="departCityItems"
            value-key="value"
            label-key="label"
            placeholder="Начните вводить город"
            class="w-full"
            :disabled="searching"
          />
        </UFormField>
        <UButton
          color="primary"
          class="h-12 shrink-0 rounded-xl px-5 text-sm font-semibold"
          :loading="searching"
          :disabled="!selectedDepartCity || searching"
          @click="
            modeWasSwitched && selectedDepartCity?.cid === rememberedCid
              ? returnToTours()
              : findTours()
          "
        >
          {{ modeWasSwitched ? 'К турам' : 'Найти туры' }}
        </UButton>
      </div>
      <UAlert
        v-if="toursNotFound"
        class="mt-4"
        color="warning"
        variant="subtle"
        description="Туры из выбранного города на эти даты не найдены. Варианты проживания остаются доступны ниже."
      />
      <UAlert v-else-if="searchError" class="mt-4" color="error" variant="subtle" :description="searchError" />
    </template>
  </section>
</template>
