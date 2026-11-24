<script setup lang="ts">
  import type { AleanTourAvailabilityResponse } from '#shared/types/dto/alean-tour-availability.dto';
  import type { AleanDepartCityOption } from '#shared/types/dto/alean-tour-catalog.dto';
  import { formatLocalDate } from '#shared/booking/stayQuery';
  import { apiFetch } from '~/common/api/client';
  import useSearch from '~/common/stores/useSearchInitData';
  import { useListingPageContext } from '~/modules/Listing/features/listing-session';

  const props = defineProps<{
    hotelCid: string;
  }>();

  const route = useRoute();
  const router = useRouter();
  const { stay, availability, quote } = useListingPageContext();
  const { departCities, loadSearchData } = useSearch();

  const selectedDepartCity = ref<AleanDepartCityOption | null>(null);
  const searching = ref(false);
  const searchError = ref<string | null>(null);
  const toursNotFound = ref(false);
  const modeWasSwitched = ref(false);
  const rememberedCid = ref<string | null>(null);

  const isTourMode = computed(() => availability.mode.value === 'tour');
  const isTourLoading = availability.isLoading;
  const hasTourOffers = computed(
    () => quote.value?.source === 'ALEAN' && quote.value.mode === 'tour' && quote.value.hasOffers,
  );

  function queryDepartCid() {
    const cid = Array.isArray(route.query.departCityCid)
      ? route.query.departCityCid[0]
      : route.query.departCityCid;
    const text = cid?.toString().trim();
    return text || null;
  }

  function rememberCity(departCityCid: string) {
    rememberedCid.value = departCityCid;
    modeWasSwitched.value = true;
  }

  function applyCity(cid: string | null) {
    if (!cid) return;
    const city = departCities.value.find((item) => item.cid === cid);
    if (city) selectedDepartCity.value = city;
  }

  function syncSelectedFromQuery() {
    const fromQuery = queryDepartCid();

    if (fromQuery) {
      applyCity(fromQuery);
      rememberCity(fromQuery);
      return;
    }

    applyCity(rememberedCid.value ?? selectedDepartCity.value?.cid ?? null);
  }

  onMounted(() => {
    void loadSearchData().then(syncSelectedFromQuery);
  });

  watch(
    () => route.query.departCityCid,
    () => {
      syncSelectedFromQuery();
      toursNotFound.value = false;
      searchError.value = null;
    },
  );

  watch(departCities, syncSelectedFromQuery);

  watch(
    () => [stay.value.checkIn, stay.value.checkOut, stay.value.adults, stay.value.childrenAges],
    () => {
      toursNotFound.value = false;
      searchError.value = null;
    },
  );

  function hasTourPackages(response: AleanTourAvailabilityResponse) {
    return response.rooms.some((room) => room.packages.length > 0);
  }

  async function findTours() {
    const city = selectedDepartCity.value;
    if (!city || !stay.value.checkIn || !stay.value.checkOut || searching.value) {
      return;
    }

    searching.value = true;
    toursNotFound.value = false;
    searchError.value = null;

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
            childrenAges: stay.value.childrenAges,
          },
        },
      );

      if (!response || !hasTourPackages(response)) {
        toursNotFound.value = true;
        return;
      }

      rememberCity(city.cid);
      await router.replace({
        query: {
          ...route.query,
          departCityCid: city.cid,
        },
      });
    } catch {
      searchError.value = 'Не удалось найти туры. Попробуйте ещё раз.';
    } finally {
      searching.value = false;
    }
  }

  async function backToStay() {
    if (selectedDepartCity.value) rememberCity(selectedDepartCity.value.cid);
    const query = { ...route.query };
    delete query.departCityCid;
    delete query.tourCid;
    toursNotFound.value = false;
    searchError.value = null;
    await router.replace({ query });
  }

  async function returnToTours() {
    const city = selectedDepartCity.value;
    if (!city || searching.value) return;

    rememberCity(city.cid);
    await router.replace({
      query: {
        ...route.query,
        departCityCid: city.cid,
      },
    });
  }
</script>

<template>
  <section
    class="mb-6 rounded-2xl p-4 sm:p-5"
    :class="isTourMode ? 'bg-md3-primaryContainer/40 ring-1 ring-md3-primary/30' : 'bg-md3-surfaceContainerLow'"
    aria-label="Поиск туров"
  >
    <template v-if="isTourMode">
      <v-alert
        v-if="hasTourOffers"
        type="success"
        variant="tonal"
        density="compact"
        rounded="lg"
        :text="`Туры найдены. Ниже пакеты с перелётом${selectedDepartCity ? ` из ${selectedDepartCity.name}` : ''}.`"
      />
      <v-alert
        v-else-if="!isTourLoading"
        type="warning"
        variant="tonal"
        density="compact"
        rounded="lg"
        text="Туры на эти параметры не найдены. Ниже обычные варианты проживания."
      />
      <div class="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <v-autocomplete
          v-model="selectedDepartCity"
          :items="departCities"
          item-title="name"
          item-value="cid"
          return-object
          label="Город вылета"
          variant="outlined"
          density="comfortable"
          hide-details
          class="min-w-0 flex-1"
          :disabled="searching"
        />
        <div class="flex shrink-0 flex-col gap-2 sm:flex-row">
          <v-btn
            color="primary"
            variant="flat"
            class="!h-12 !rounded-xl !px-5 !text-sm !font-semibold !normal-case"
            :loading="searching"
            :disabled="!selectedDepartCity || searching"
            @click="findTours"
          >
            Обновить
          </v-btn>
          <v-btn
            variant="outlined"
            color="primary"
            class="!h-12 !rounded-xl !px-5 !text-sm !font-semibold !normal-case"
            :disabled="searching"
            @click="backToStay"
          >
            К проживанию
          </v-btn>
        </div>
      </div>
    </template>

    <template v-else>
      <div class="mb-4">
        <h3 class="m-0 text-base font-semibold leading-6 text-md3-onSurface sm:text-lg">
          Нужен тур с перелётом?
        </h3>
        <p class="mb-0 mt-1 text-sm leading-5 text-md3-onSurfaceVariant">
          <template v-if="modeWasSwitched">
            Сейчас проживание. Город вылета сохранён — можно сразу вернуться к турам.
          </template>
          <template v-else>
            Сейчас показаны только номера. Выберите город вылета — переключим список на пакеты.
          </template>
        </p>
      </div>
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start">
        <v-autocomplete
          v-model="selectedDepartCity"
          :items="departCities"
          item-title="name"
          item-value="cid"
          return-object
          label="Город вылета"
          placeholder="Начните вводить город"
          variant="outlined"
          density="comfortable"
          hide-details="auto"
          clearable
          class="min-w-0 flex-1"
          :disabled="searching"
        />
        <v-btn
          color="primary"
          variant="flat"
          class="!h-12 shrink-0 !rounded-xl !px-5 !text-sm !font-semibold !normal-case"
          :loading="searching"
          :disabled="!selectedDepartCity || searching"
          @click="
            modeWasSwitched && selectedDepartCity?.cid === rememberedCid
              ? returnToTours()
              : findTours()
          "
        >
          {{ modeWasSwitched ? 'К турам' : 'Найти туры' }}
        </v-btn>
      </div>
      <v-alert
        v-if="toursNotFound"
        class="mt-4"
        type="warning"
        variant="tonal"
        density="compact"
        rounded="lg"
        text="Туры из выбранного города на эти даты не найдены. Варианты проживания остаются доступны ниже."
      />
      <v-alert
        v-else-if="searchError"
        class="mt-4"
        type="error"
        variant="tonal"
        density="compact"
        rounded="lg"
        :text="searchError"
      />
    </template>
  </section>
</template>
