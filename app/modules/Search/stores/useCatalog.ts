import type { IQueryBooking } from '~/modules/Booking/types/query.types';
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types';
import type { FiltersDTO, GetAvailableListingsDTO } from '~/modules/Search/types/dto.types';
import { useDebounce } from '~/modules/Search/composables/useDebounce';
import { catalogApiService } from '~/modules/Search/services/CatalogApiService';
import { usePagination } from '~/modules/Search/stores/usePagination';
import { useSeoStore } from '~/modules/Search/stores/useSeoStore';
import useSearchNavigation from '~/modules/Search/composables/useSearchNavigation';
import type {
  IListingItemResponse,
  IListingCatalogResponse,
} from '#shared/types/response/listing.response';

const defaultBookingDTO = {
  citySlug: null,
  checkIn: null,
  checkOut: null,
  peoples: 2,
};

const defaultFiltersDTO = {
  priceFrom: null,
  priceTo: null,
  amenitiesId: [],
  foodsId: [],
  housingTypesId: [],
  minRoomCount: null,
  infrastructureId: [],
  listingTypes: [],
};

export const useCatalog = defineStore('catalog', () => {
  // State management
  const bookingDTO = ref<BookingInfoDTO>(defaultBookingDTO);
  const filtersDTO = ref<FiltersDTO>(defaultFiltersDTO);
  const selectedManagerId = ref<number | null>(null);
  const loadingError = ref<string | null>(null);
  const listingsList = ref<IListingItemResponse[]>([]);
  const listingsCount = ref<number>(0);
  const sortBy = ref<'increase' | 'decrease' | 'popularity' | 'sea-distance' | 'last' | 'early'>(
    'popularity',
  );

  // Composed functionality
  const pagination = usePagination();
  const seo = useSeoStore();
  const navigation = useSearchNavigation();

  // Methods
  function createBookingDTO(query: IQueryBooking, citySlug: string | null): BookingInfoDTO {
    const childrenWithExtraPlaces = query.childrenAges
      ? query.childrenAges.reduce((acc, val) => (val > 7 ? acc + 1 : 0), 0)
      : 0;

    bookingDTO.value = {
      citySlug: citySlug,
      checkIn: query.checkIn,
      checkOut: query.checkOut,
      peoples: query.adults + childrenWithExtraPlaces,
    };

    return bookingDTO.value;
  }

  function setFiltersDTO(filters: FiltersDTO): void {
    filtersDTO.value = filters;
  }

  function refreshListingList(): void {
    listingsList.value = [];
    pagination.resetPagination();
    loadingError.value = null;
  }

  async function fetchCatalog(): Promise<IListingCatalogResponse> {
    const params: GetAvailableListingsDTO & { page: number } = {
      booking: bookingDTO.value,
      filters: filtersDTO.value,
      sortBy: sortBy.value,
      managerId: selectedManagerId.value,
      page: pagination.currentPage,
    };

    return catalogApiService.fetchAvailableListings(params);
  }

  async function loadListings(): Promise<void> {
    if (!pagination.shouldLoadMore) return;

    pagination.setLoading(true);

    try {
      const { count, listings } = await fetchCatalog();

      if (listings.length === 0) {
        pagination.setHasMore(false);
        return;
      }

      listingsList.value.push(...listings);
      listingsCount.value = count;
      pagination.nextPage();

      // Check if we've loaded all available listings
      if (listingsList.value.length >= count) {
        pagination.setHasMore(false);
      }
    } catch (error: unknown) {
      console.error('Ошибка при загрузке данных:', error);
      const message =
        typeof error === 'object' &&
        error !== null &&
        'data' in error &&
        typeof (error as { data?: { message?: unknown } }).data?.message === 'string'
          ? (error as { data?: { message?: string } }).data?.message
          : 'Произошла ошибка при загрузке';
      loadingError.value = message ?? 'Произошла ошибка при загрузке';
    } finally {
      pagination.setLoading(false);
      pagination.setFiltering(false);
    }
  }

  const debouncedRefreshListingList = useDebounce(async () => {
    refreshListingList();
    pagination.setFiltering(true);

    try {
      const { count, listings } = await fetchCatalog();
      listingsList.value = listings;
      listingsCount.value = count;
      pagination.nextPage();

      // Check if we have more listings to load
      if (listings.length >= count || listings.length === 0) {
        pagination.setHasMore(false);
      } else {
        pagination.setHasMore(true);
      }
    } catch (error) {
      console.error('Ошибка при загрузке данных:', error);
    } finally {
      pagination.setFiltering(false);
    }
  }, 400);

  // Computed values
  const listingsCountText = computed(() => {
    if (pagination.isLoading || pagination.isFiltering) {
      return 'Загрузка вариантов жилья...';
    } else {
      return `Найдено ${listingsCount.value} вариантов жилья`;
    }
  });

  return {
    // State
    listingsList,
    sortBy,
    selectedManagerId,
    bookingDTO: readonly(bookingDTO),
    filtersDTO: readonly(filtersDTO),
    loadingError: readonly(loadingError),
    listingsCountText,

    // Pagination state and methods
    currentPage: toRef(pagination, 'currentPage'),
    hasMore: toRef(pagination, 'hasMore'),
    isLoading: toRef(pagination, 'isLoading'),
    isFiltering: toRef(pagination, 'isFiltering'),
    shouldLoadMore: toRef(pagination, 'shouldLoadMore'),

    // SEO state and methods
    seoPage: seo.seoPage,
    listingTypeSEOPage: seo.listingTypeSEOPage,
    cityListingTypeSEOPage: seo.cityListingTypeSEOPage,
    fetchSeoPage: seo.fetchSeoPage,
    setListingTypeSEOPage: seo.setListingTypeSEOPage,
    setCityListingTypeSEOPage: seo.setCityListingTypeSEOPage,

    // Navigation methods
    getRedirectPath: navigation.getRedirectPath,
    performNavigation: navigation.performNavigation,

    // Methods
    createBookingDTO,
    setFiltersDTO,
    loadListings,
    listingsCount,
    fetchCatalog,
    refreshListingList,
    debouncedRefreshListingList,
  };
});
