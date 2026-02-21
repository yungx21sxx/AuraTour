import type { IQueryBooking } from '~/modules/Booking/types/query.types';
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types';
import type { FiltersDTO, GetAvailableListingsDTO } from '~/modules/Search/types/dto.types';
import { useDebounce } from '~/modules/Search/composables/useDebounce';
import { catalogApiService } from '~/modules/Search/services/CatalogApiService';
import usePagination from '~/modules/Search/composables/usePagination';
import useSeoStore from '~/modules/Search/stores/useSeoStore';
import useSearchNavigation from '~/modules/Search/composables/useSearchNavigation';
import type {
  IListingItemResponse,
  IListingCatalogResponse,
} from '#shared/types/response/listing.response';

export default function useCatalog() {
  // State management
  const bookingDTO = useState<BookingInfoDTO>('booking-dto');
  const filtersDTO = useState<FiltersDTO>('filtersDTO');
  const selectedManagerId = useState<number | null>('selected-manager-id', () => null);
  const loadingError = useState<string | null>('loadingError', () => null);
  const listingsList = useState<IListingItemResponse[]>('listings-list', () => shallowRef([]));
  const listingsCount = useState<number>('listings-count', () => 0);
  const sortBy = useState<
    'increase' | 'decrease' | 'popularity' | 'sea-distance' | 'last' | 'early'
  >('sort-by', () => 'popularity');

  // Composed functionality
  const pagination = usePagination();
  const seo = useSeoStore();
  const navigation = useSearchNavigation();

  // Methods
  function createBookingDTO(query: IQueryBooking, citySlug: string | null): BookingInfoDTO {
    const childrenWithExtraPlaces = query.childrenAges
      ? query.childrenAges.reduce((acc, val) => (val > 7 ? (acc += 1) : 0), 0)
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
      page: pagination.currentPage.value,
    };

    return catalogApiService.fetchAvailableListings(params);
  }

  async function loadListings(): Promise<void> {
    if (!pagination.shouldLoadMore.value) return;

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
    if (pagination.isLoading.value || pagination.isFiltering.value) {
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
    currentPage: pagination.currentPage,
    hasMore: pagination.hasMore,
    isLoading: pagination.isLoading,
    isFiltering: pagination.isFiltering,
    shouldLoadMore: pagination.shouldLoadMore,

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
}
