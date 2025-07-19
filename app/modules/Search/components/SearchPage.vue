<script setup lang="ts">
import HeaderDesktop from "~/modules/Search/components/HeaderDesktop.vue";
import FilterForm from "~/modules/Search/components/filters/FilterForm.vue";
import FilterFormModal from "~/modules/Search/components/filters/FilterFormModal.vue";
import type {TSearchType} from "~/modules/Search/types/search.types";
import useBooking from '~/modules/Booking/composables/useBooking';
import useSearch from '~/modules/Booking/composables/useSearch';

import useCatalog from '~/modules/Search/composables/useCatalog';
import useFilters from '~/modules/Search/composables/useFilters';

import type {IQueryBooking} from '~/modules/Booking/types/query.types';
import type {FiltersDTO} from '~/modules/Search/types/dto.types';

import HeaderSEO from "~/modules/Search/components/HeaderSEO.vue";

import CatalogListingsList from "~/modules/Search/components/CatalogListingsList.vue";
import useMapCatalog from "~/modules/Search/composables/useMapCatalog";
import CatalogListingsMap from "~/modules/Search/components/CatalogListingsMap.vue";

import CatalogListingsMapModal from "~/modules/Search/components/CatalogListingsMapModal.vue";
import {mdiArrowUpCircleOutline, mdiChevronUp, mdiMapOutline} from "@mdi/js";


const {searchType = 'ALL'} = defineProps<{
  searchType: TSearchType
}>()

const route = useRoute();
const router = useRouter();

const {
  setBookingQuery,
  parseBookingRouteQuery,
  bookingModals,
  openSetDateModal,
} = useBooking();

const {
  createBookingDTO,
  sortBy,
  setFiltersDTO,

  currentPage,
  isLoading,
  listingTypeSEOPage,
  cityListingTypeSEOPage,
  getSeoPage,
  seoPage,
  listingsList,
  fetchCatalog,
  isFiltering
} = useCatalog();

const {searchData} = useSearch();

const {fetchBookingFilters, parseQueryParams, setFiltersFromQuery} = useFilters();
const {loadSearchData, setChosenCityBySlug, chosenCity, getChosenTypeBySlug} = useSearch();
const {mapModalIsOpen} = useMapCatalog()


// Получаем параметры маршрута
const citySlug = route.params.citySlug as string || null;
const typeSlug = route.params.typeSlug as string || null;

// Объединяем параметры из маршрута и query
const query = {...route.query};

// Парсим query параметры, связанные с бронированием
const bookingParameters: IQueryBooking = parseBookingRouteQuery(query);

// Загружаем данные для поиска города
await loadSearchData();

setChosenCityBySlug(citySlug);
bookingModals.value.location.slug = citySlug;

// Устанавливаем данные для бронирования (даты, гости)
setBookingQuery(query);

// Создаем тело запроса на сервер для фильтрации по информации о бронировании
createBookingDTO(bookingParameters, citySlug);

// Парсим query для фильтрации
const parsedFilterParams: FiltersDTO = parseQueryParams(query);

if (typeSlug || citySlug) {
  await getSeoPage(citySlug, typeSlug);
}


if (typeSlug && !citySlug) {
  listingTypeSEOPage.value = true;
} else if (typeSlug && citySlug) {
  cityListingTypeSEOPage.value = true;
}
isFiltering.value = true;
onMounted(async () => {

  setFiltersDTO(parsedFilterParams);
  console.log(parsedFilterParams)

  await fetchBookingFilters(bookingParameters, chosenCity.value ? chosenCity.value.id : null);
  const initialData = await fetchCatalog();
  setFiltersFromQuery(parsedFilterParams)
// Обработка ошибки при загрузке данных на сервере
  if (!initialData) {
    console.error('Ошибка при загрузке данных на сервере:');
  }


// Инициализируем данные
  if (initialData && listingsList.value.listings.length > 0) {
    listingsList.value.listings = initialData.listings;
    listingsList.value.count = initialData.count;
    currentPage.value = 2; // Устанавливаем следующую страницу для загрузки
  }
  isFiltering.value = false;
})


if (typeSlug) {
  const searchedType = getChosenTypeBySlug(typeSlug);
  if (searchedType) {
    parsedFilterParams.housingTypesId = [searchedType.id];
  }
}


const mapKey = ref(Date.now())
const {mapCatalogIsOpen} = useMapCatalog();

watch(mapCatalogIsOpen, () => {
  mapKey.value = Date.now()
})

const cityName = searchData.value.cities.find(city => city.slug === citySlug)?.cityName;

if (!seoPage.value) {
  if (searchType === 'ALL') {
    useSeoMeta({
      title: 'Поиск жилья в Абхазии — все объекты для отдыха у моря',
      description: 'Ищете жилье в Абхазии? Мы предлагаем широкий выбор квартир, домов, гостевых домов и отелей. Удобный поиск по цене, локации и удобствам. Бронируйте с гарантией лучшей цены!'
    })
  } else if (searchType === 'CITY-ONLY') {
    useSeoMeta({
      title: `${cityName} 2025 | Жилье посуточно у моря`,
      description: `${cityName} 2025, жилье посуточно. Квартиры посуточно, гостиницы, гостевые дома. Персональный подбор жилья, трансферы и экскурсии. Цены от 1 000₽/сутки!`
    })
  }
}

</script>
<template>
  <!-- Меню для изменения информации о бронировании -->
  <HeaderSEO v-if="seoPage"/>
  <HeaderDesktop v-else/>
  <main class="catalog wrapper">
    <aside class="catalog__sidebar relative">
      <div
          style="background-size: cover; background: url('/map.png') center no-repeat; border-radius: 16px; padding: 32px; margin-bottom: 24px"
      >
        <v-btn :prepend-icon="mdiMapOutline" color="tertiaryContainer" block @click="mapModalIsOpen = true">Показать на
          карте
        </v-btn>
      </div>
      <FilterForm/>
    </aside>
    <section class="catalog__content">
      <CatalogListingsMap v-if="mapCatalogIsOpen"/>
      <CatalogListingsList v-else/>
    </section>
  </main>
  <!-- Модальное окно с фильтрами -->
  <FilterFormModal/>
  <CatalogListingsMapModal/>
</template>


<style scoped lang="scss">

.catalog {
  display: grid;
  grid-template-columns: 1fr 3fr;
  gap: 42px;
  margin-top: 32px;
  position: relative;
  overflow: visible;

  &__sidebar {
    position: relative;
    overflow: visible;
    align-self: start;
  }


  @media screen and (max-width: 950px) {
    margin-top: 24px !important;
    display: block;
    &__sidebar {
      display: none;
    }
  }
}


</style>