import { readApiErrorMessage } from '~/common/api/client';
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types';
import type { IQueryBooking } from '~/common/types/query-booking';
import { BookingService } from '~/common/services/BookingService';
import { useDebounce } from '~/common/lib/useDebounce';
import {
  fetchAvailableListings,
  fetchMapListings as requestMapListings,
  fetchSeoPage as requestSeoPage,
} from '~/modules/Search/services/CatalogApiService';
import { fetchFilters } from '~/modules/Search/services/FiltersApiService';
import type {
  FiltersDTO,
  GetAvailableListingsDTO,
  IFiltersInput,
} from '~/modules/Search/types/dto.types';
import type { IFiltersResponse, ISeoPage } from '~/modules/Search/types/response.types';
import type { IListingItemResponse } from '#shared/types/response/listing.response';
import {
  defaultFiltersInput,
  filtersInputToDto,
  filtersQueryToInput,
  cleanObject,
} from '~/modules/Search/utils/parseFiltersQuery';
import { getSearchRedirectPath, type SeoKind } from '~/modules/Search/utils/getSearchRedirectPath';

const defaultBooking: BookingInfoDTO = {
  citySlug: null,
  checkIn: null,
  checkOut: null,
  peoples: 2,
};

function toBookingDto(query: IQueryBooking, citySlug: string | null): BookingInfoDTO {
  const childrenWithExtraPlaces = query.childrenAges
    ? query.childrenAges.reduce((acc, val) => (val > 7 ? acc + 1 : 0), 0)
    : 0;

  return {
    citySlug,
    checkIn: query.checkIn,
    checkOut: query.checkOut,
    peoples: query.adults + childrenWithExtraPlaces,
  };
}

function readErrorMessage(error: unknown): string {
  return readApiErrorMessage(error, 'Произошла ошибка при загрузке');
}

export const useSearchStore = defineStore('search-page', () => {
  const route = useRoute();

  const bookingQuery = ref<IQueryBooking | null>(null);
  const booking = ref<BookingInfoDTO>({ ...defaultBooking });
  const chosenFilters = ref<IFiltersInput>(defaultFiltersInput());
  const sortBy = ref<GetAvailableListingsDTO['sortBy']>('popularity');
  const selectedManagerId = ref<number | null>(null);

  const listings = ref<IListingItemResponse[]>([]);
  const listingsCount = ref(0);
  const page = ref(1);
  const hasMore = ref(true);
  const listLoading = ref(false);
  const filtering = ref(false);
  const listError = ref<string | null>(null);

  const filterOptions = ref<IFiltersResponse | null>(null);
  const filtersModalOpen = ref(false);
  const mapOpen = ref(false);

  const seoPage = ref<ISeoPage | null>(null);
  const seoKind = ref<SeoKind>('none');

  const filtersDto = computed(() => filtersInputToDto(chosenFilters.value));

  const isAnyFilterSelected = computed(() => {
    const filters = chosenFilters.value;
    const hasArrayFilter =
      filters.amenitiesId.length > 0 ||
      filters.foodsId.length > 0 ||
      filters.housingTypesId.length > 0 ||
      filters.infrastructureId.length > 0 ||
      filters.listingTypes.length > 0;

    const options = filterOptions.value;
    const hasPriceFilter =
      !!filters.priceRange &&
      !!options &&
      (filters.priceRange[0] !== options.priceFrom || filters.priceRange[1] !== options.priceTo);

    const hasRoomFilter = filters.minRoomCount !== null && filters.minRoomCount !== 1;

    return hasArrayFilter || hasPriceFilter || hasRoomFilter;
  });

  const listingsCountText = computed(() => {
    if (listLoading.value || filtering.value) {
      return 'Загрузка вариантов жилья...';
    }

    return `Найдено ${listingsCount.value} вариантов жилья`;
  });

  const canLoadMore = computed(() => !listLoading.value && hasMore.value);

  function currentPathParams() {
    return {
      citySlug: (route.params.citySlug as string) || null,
      typeSlug: (route.params.typeSlug as string) || null,
      seoKind: seoKind.value,
    };
  }

  async function fetchCatalogPage() {
    const params: GetAvailableListingsDTO & { page: number } = {
      booking: booking.value,
      filters: filtersDto.value,
      sortBy: sortBy.value,
      managerId: selectedManagerId.value,
      page: page.value,
    };

    return fetchAvailableListings(params);
  }

  async function loadFirstPage() {
    listings.value = [];
    page.value = 1;
    hasMore.value = true;
    listError.value = null;
    filtering.value = true;

    try {
      const { count, listings: nextListings } = await fetchCatalogPage();
      listings.value = nextListings;
      listingsCount.value = count;
      page.value = 2;
      hasMore.value = nextListings.length > 0 && nextListings.length < count;
    } catch (error) {
      console.error('Ошибка при загрузке данных:', error);
      listError.value = readErrorMessage(error);
    } finally {
      filtering.value = false;
    }
  }

  async function loadMore() {
    if (!canLoadMore.value) return;

    listLoading.value = true;

    try {
      const { count, listings: nextListings } = await fetchCatalogPage();

      if (nextListings.length === 0) {
        hasMore.value = false;
        return;
      }

      listings.value.push(...nextListings);
      listingsCount.value = count;
      page.value += 1;

      if (listings.value.length >= count) {
        hasMore.value = false;
      }
    } catch (error) {
      console.error('Ошибка при загрузке данных:', error);
      listError.value = readErrorMessage(error);
    } finally {
      listLoading.value = false;
      filtering.value = false;
    }
  }

  async function applyFilters() {
    filtering.value = true;

    try {
      const bookingService = new BookingService();
      const path = getSearchRedirectPath(currentPathParams());

      await navigateTo({
        path,
        query: cleanObject({
          ...bookingService.getBookingQueryLinkParameters(),
          ...filtersDto.value,
        }),
      });

      await loadFirstPage();

      if (mapOpen.value) {
        await refreshNuxtData('map-listings-list');
      }
    } catch (error) {
      console.error('Ошибка при загрузке данных:', error);
      filtering.value = false;
    }
  }

  const scheduleApplyFilters = useDebounce(() => {
    void applyFilters();
  }, 500);

  const scheduleReload = useDebounce(() => {
    void loadFirstPage();
  }, 400);

  let ignoreChosenFiltersWatch = false;
  let listening = false;

  watch(
    chosenFilters,
    () => {
      if (!listening || ignoreChosenFiltersWatch) return;
      filtering.value = true;
      scheduleApplyFilters();
    },
    { deep: true, flush: 'sync' },
  );

  watch([sortBy, selectedManagerId], () => {
    if (!listening) return;
    filtering.value = true;
    scheduleReload();
  });

  function listen() {
    listening = true;
  }

  function init(input: {
    bookingQuery: IQueryBooking;
    citySlug: string | null;
    filters: FiltersDTO;
  }) {
    ignoreChosenFiltersWatch = true;
    bookingQuery.value = input.bookingQuery;
    booking.value = toBookingDto(input.bookingQuery, input.citySlug);
    chosenFilters.value = filtersQueryToInput(input.filters);
    ignoreChosenFiltersWatch = false;
  }

  function setBooking(query: IQueryBooking, citySlug: string | null) {
    bookingQuery.value = query;
    booking.value = toBookingDto(query, citySlug);
  }

  async function loadFilterOptions(cityId: number | null) {
    const query = bookingQuery.value;
    if (!query) {
      throw new Error('Параметры не инициализированы');
    }

    try {
      const data = await fetchFilters({
        cityId,
        checkIn: query.checkIn,
        checkOut: query.checkOut,
        peoples: query.adults,
      });

      if (data) {
        filterOptions.value = data;
      }
    } catch (error) {
      console.error('Ошибка при загрузке фильтров:', error);
    }
  }

  function resetFilters() {
    chosenFilters.value = defaultFiltersInput();
  }

  async function loadSeoPage(citySlug: string | null, typeSlug: string | null) {
    if (typeSlug && !citySlug) seoKind.value = 'type';
    else if (typeSlug && citySlug) seoKind.value = 'city-type';
    else seoKind.value = 'none';

    if (!citySlug && !typeSlug) {
      seoPage.value = null;
      return null;
    }

    const pageData = await requestSeoPage(citySlug, typeSlug);
    seoPage.value = pageData;
    return pageData;
  }

  function fetchMapListings() {
    return requestMapListings(booking.value, filtersDto.value);
  }

  return {
    bookingQuery,
    booking,
    chosenFilters,
    sortBy,
    selectedManagerId,
    listings,
    listingsCount,
    page,
    hasMore,
    listLoading,
    filtering,
    listError,
    filterOptions,
    filtersModalOpen,
    mapOpen,
    seoPage,
    seoKind,
    filtersDto,
    isAnyFilterSelected,
    listingsCountText,
    canLoadMore,
    init,
    setBooking,
    loadFilterOptions,
    loadFirstPage,
    loadMore,
    resetFilters,
    loadSeoPage,
    fetchMapListings,
    scheduleReload,
    listen,
  };
});
