<script setup lang="ts">
  import { ApiError } from '~/common/api/client';
  import useAdmin from '~/modules/Auth/composables/useAdmin';
  import CatalogHeader from '~/modules/Search/components/CatalogHeader.vue';
  import CatalogListingsList from '~/modules/Search/components/CatalogListingsList.vue';
  import CatalogListingsNotice from '~/modules/Search/components/CatalogListingsNotice.vue';
  import CatalogMapButton from '~/modules/Search/components/CatalogMapButton.vue';
  import CatalogListingsMapModal from '~/modules/Search/components/CatalogListingsMapModal.vue';
  import ChosenFiltersChips from '~/modules/Search/components/filters/ChosenFiltersChips.vue';
  import FilterForm from '~/modules/Search/components/filters/FilterForm.vue';
  import FilterFormBookingInfo from '~/modules/Search/components/filters/FilterFormBookingInfo.vue';
  import FilterFormModal from '~/modules/Search/components/filters/FilterFormModal.vue';
  import { getSortOptions } from '~/modules/Search/constants/sortOptions';
  import { useCatalogService } from '~/modules/Search/composables/useCatalogService';
  import useSearchPageInit from '~/modules/Search/composables/useSearchPageInit';
  import useSearchHead from '~/modules/Search/composables/useSearchHead';
  import { useSearchStore } from '~/modules/Search/stores/useSearchStore';
  import { useBookingData } from '~/common/stores/useBookingData';
  import { formatLocalDate, parseLocalDate } from '#shared/booking/stayQuery';
  import { getSearchType } from '~/modules/Search/utils/getSearchType';

  const route = useRoute();
  const isToursPage = computed(() => route.path === '/search/tours');
  const citySlug = computed(() => (route.params.citySlug as string) || null);
  const typeSlug = computed(() => (route.params.typeSlug as string) || null);
  const searchType = computed(() => getSearchType(citySlug.value, typeSlug.value));

  const pageLoading = ref(true);
  const pageError = ref<ApiError | null>(null);

  function catchCatalogError(error: unknown) {
    if (!(error instanceof ApiError)) throw error;
    pageError.value = error;
  }

  const VPN_IMAGES_ALERT_KEY = 'aura:search-vpn-images-alert-shown';
  const filtersOpen = ref(false);
  const mapOpen = ref(false);
  const findingTours = ref(false);
  const tourModeAlert = ref<string | null>(null);
  const showVpnImagesAlert = ref(false);
  const search = useSearchStore();
  const booking = useBookingData();
  const pageInit = useSearchPageInit();

  function markVpnImagesAlertShown() {
    if (import.meta.client) {
      localStorage.setItem(VPN_IMAGES_ALERT_KEY, '1');
    }
  }

  function dismissVpnImagesAlert() {
    showVpnImagesAlert.value = false;
    markVpnImagesAlertShown();
  }

  const catalogService = useCatalogService(
    mapOpen,
    (error) => {
      pageError.value = error;
    },
    findingTours,
    tourModeAlert,
  );

  const isAdmin = useAdmin();
  const sortOptions = getSortOptions(isAdmin);
  // Имена администраторов для селекта. На выдачу не влияет.
  const { data: managers, pending: managersPending } = useLazyFetch('/api/users/load-managers');

  // Формы брони читают режим сразу, ещё до разбора адреса.
  catalogService.setSearchMode(isToursPage.value);

  // Жильё: title, description и JSON-LD. У туров отдельной SEO-страницы нет.
  if (!isToursPage.value) {
    await useSearchHead({ searchType, citySlug, typeSlug });
  }

  // Словари городов и типов, затем адрес записывается в стор брони и стор каталога.
  // Список объектов здесь не запрашивается: этот шаг выполняется и на сервере.
  try {
    await pageInit.initializeSearchPage();
  } catch (error) {
    catchCatalogError(error);
    pageLoading.value = false;
  }

  // Даты и гости. Город приходит отдельным эмитом формы и сам переход не запускает.
  if (!isToursPage.value) {
    watch(
      () => {
        const dates = booking.bookingDates;
        const people = booking.peopleCount;
        return [
          dates.from?.getTime() ?? '',
          dates.to?.getTime() ?? '',
          people.adults,
          people.children,
          people.childrenAges.join(','),
        ].join('|');
      },
      () => {
        catalogService.applyStay();
      },
    );
  }

  async function maybeShowVpnImagesAlert() {
    if (localStorage.getItem(VPN_IMAGES_ALERT_KEY)) return;

    try {
      const response = await fetch('https://ipwho.is/');
      if (!response.ok) return;
      const data = (await response.json()) as { success?: boolean; country_code?: string };
      if (!data.success || !data.country_code || data.country_code === 'RU') return;
    } catch {
      return;
    }

    showVpnImagesAlert.value = true;
    markVpnImagesAlertShown();
  }

  onMounted(async () => {
    void maybeShowVpnImagesAlert();

    // В браузере: опции фильтров и первая страница.
    // Туры без маршрута внутри loadInitialData сразу выходят.
    if (!pageInit.isInitialized.value) {
      pageLoading.value = false;
      return;
    }

    try {
      await pageInit.loadInitialData();
    } catch (error) {
      catchCatalogError(error);
    } finally {
      pageLoading.value = false;
    }
  });

  async function loadMore() {
    try {
      await search.loadMore();
    } catch (error) {
      catchCatalogError(error);
    }
  }

  function selectSuggestedDeparture(day: string) {
    const tour = search.tourSearch;
    const checkIn = parseLocalDate(day);
    const previousIn = tour ? parseLocalDate(tour.checkIn) : null;
    const previousOut = tour ? parseLocalDate(tour.checkOut) : null;
    if (!tour || !checkIn || !previousIn || !previousOut) return;

    const nights = Math.round(
      (Date.UTC(previousOut.getFullYear(), previousOut.getMonth(), previousOut.getDate()) -
        Date.UTC(previousIn.getFullYear(), previousIn.getMonth(), previousIn.getDate())) /
        86_400_000,
    );
    const checkOut = new Date(checkIn);
    checkOut.setDate(checkOut.getDate() + nights);
    booking.setBookingDates(checkIn, checkOut);

    void catalogService.findTours({
      ...tour,
      checkIn: formatLocalDate(checkIn),
      checkOut: formatLocalDate(checkOut),
    });
  }

  const reloadPage = () => {
    if (import.meta.client) {
      window.location.reload();
    }
  };

  const showCatalogFilters = computed(
    () =>
      !search.noToursFound &&
      !findingTours.value &&
      !(search.catalogKind === 'tours' && search.filtering && search.listingsCount === 0),
  );
</script>

<template>
  <CatalogHeader
    :mode="booking.searchMode"
    :mode-alert="tourModeAlert"
    @change-mode="catalogService.changeSearchMode"
  >
    <FilterFormBookingInfo
      :finding-tours="findingTours"
      :show-filters="showCatalogFilters"
      @open-filters="filtersOpen = true"
      @select-city="catalogService.selectCity"
      @find-tours="catalogService.findTours"
      @select-listing-type="catalogService.selectListingType"
      @select-hotel="catalogService.selectHotel"
    />
  </CatalogHeader>

  <div
    v-if="pageLoading"
    class="flex min-h-[60vh] items-center justify-center max-md:min-h-[50vh] max-md:p-4"
  >
    <div class="p-8 text-center max-md:p-4">
      <div
        class="mx-auto h-16 w-16 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700"
        aria-hidden="true"
      />
      <p class="mt-4 text-center">Загружаем результаты поиска...</p>
    </div>
  </div>

  <div v-else-if="pageError" class="py-8 max-md:min-h-[50vh] max-md:p-4">
    <div class="wrapper">
      <UAlert
        color="error"
        variant="soft"
        title="Ошибка загрузки"
        :description="pageError.message"
        class="mb-4"
      />
      <UButton color="primary" @click="reloadPage">Обновить страницу</UButton>
    </div>
  </div>

  <template v-else>
    <main
      class="wrapper relative !pt-[30px] overflow-visible min-[951px]:!pt-11 min-[951px]:grid min-[951px]:gap-[42px]"
      :class="
        showCatalogFilters
          ? 'min-[951px]:grid-cols-[minmax(0,1fr)_minmax(0,3fr)]'
          : 'min-[951px]:grid-cols-1'
      "
    >
      <aside
        v-if="showCatalogFilters"
        class="relative hidden self-start overflow-visible rounded-xl border border-[rgba(106,109,117,0.3)] bg-neutral-50 px-4 pb-6 pt-4 min-[951px]:block"
      >
        <div class="mb-6 flex items-center justify-between">
          <h3 class="font-bold">Фильтры</h3>
          <button type="button" class="bg-none" @click="catalogService.resetFilters">Сбросить</button>
        </div>
        <CatalogMapButton v-if="!isToursPage || search.tourSearch" @open="mapOpen = true" />
        <FilterForm
          :model-value="search.chosenFilters"
          :options="search.filterOptions"
          @update:model-value="catalogService.setFilters"
        />
      </aside>

      <section class="min-h-[400px]">
        <UAlert
          v-if="showVpnImagesAlert"
          class="mb-4"
          color="primary"
          variant="outline"
          close
          title="Если пользуетесь VPN"
          description="Картинки объектов могут не отображаться при включённом VPN. Отключите VPN или обновите страницу."
          @update:open="(v) => !v && dismissVpnImagesAlert()"
        />
        <ChosenFiltersChips
          v-if="search.isAnyFilterSelected && !search.noToursFound"
          :filters="search.chosenFilters"
          class="mb-4"
          :options="search.filterOptions"
          @update:filters="catalogService.setFilters"
        />
        <div
          class="mb-4 flex w-full items-center justify-between max-[600px]:mb-0 max-[600px]:block max-[450px]:mt-2"
        >
          <div
            v-if="!search.noToursFound"
            id="listings"
            class="text-lg font-semibold text-secondary-500"
          >
            {{ search.listingsCountText }}
          </div>
          <USelect
            v-if="!search.noToursFound"
            :model-value="search.sortBy"
            class="inline-block max-w-[250px] max-[600px]:mb-4 max-[600px]:mt-4 max-[600px]:w-full max-[600px]:max-w-[500px]"
            :items="sortOptions"
            label-key="text"
            value-key="value"
        
            @update:model-value="catalogService.setSort"
          />
        </div>

        <USelect
          v-if="search.listingsCount > 0 && isAdmin && !managersPending"
          :model-value="search.selectedManagerId ?? undefined"
          :items="(managers ?? []) as { id: number; fullName: string }[]"
          label-key="fullName"
          value-key="id"
          placeholder="Администратор"
          class="mb-4"
          @update:model-value="catalogService.setManager"
        />
        <CatalogMapButton
          v-if="search.listingsCount > 0"
          mobile
          @open="mapOpen = true"
        />

        <CatalogListingsList
          v-if="search.filtering || search.listingsCount > 0"
          :listings="search.listings"
          :catalog-kind="search.catalogKind"
          :filtering="search.filtering"
          :list-loading="search.listLoading"
          :has-more="search.hasMore"
          @load-more="loadMore"
        />
        <CatalogListingsNotice
          :listings-count="search.listingsCount"
          :has-more="search.hasMore"
          :filtering="search.filtering"
          :filters-active="search.isAnyFilterSelected"
          :catalog-kind="search.catalogKind"
          :tour-search="Boolean(search.tourSearch)"
          :departure="
            search.tourSearch
              ? {
                  departCityCid: search.tourSearch.departCityCid,
                  checkIn: search.tourSearch.checkIn,
                  checkOut: search.tourSearch.checkOut,
                }
              : null
          "
          @reset="catalogService.resetFiltersAndScroll"
          @select-departure="selectSuggestedDeparture"
        />
        <UAlert
          v-if="search.listingsCount === 0 && search.catalogKind !== 'tours'"
          color="warning"
          variant="soft"
          title="У вас есть активные фильтры!"
          description="Попробуйте сбросить их, чтобы увидеть все объекты."
        >
          <template #actions>
            <UButton color="neutral" variant="soft" @click="catalogService.resetFiltersAndScroll">
              Сбросить фильтры
            </UButton>
          </template>
        </UAlert>
      </section>
    </main>

    <FilterFormModal
      v-if="showCatalogFilters"
      v-model="filtersOpen"
      :filters="search.chosenFilters"
      :count="search.listingsCount"
      :loading="search.filtering"
      :options="search.filterOptions"
      @update:filters="catalogService.setFilters"
      @reset="catalogService.resetFilters"
    />
    <CatalogListingsMapModal
      v-if="!isToursPage || search.tourSearch"
      v-model="mapOpen"
      :filters="search.chosenFilters"
      :count="search.listingsCount"
      :filtering="search.filtering"
      :options="search.filterOptions"
      @update:filters="catalogService.setFilters"
      @open-filters="filtersOpen = true"
      @error="pageError = $event"
    />
  </template>
</template>
