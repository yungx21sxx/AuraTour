import { type IQueryBooking } from "~/modules/Booking/types/query.types";
import { type BookingInfoDTO } from "~/modules/Booking/types/dto.types";
import type {
  FiltersDTO,
  GetAvailableListingsDTO,
} from "~/modules/Search/types/dto.types";
import type {
  IListingCatalogResponse,
  ISeoPage,
} from "~/modules/Search/types/response.types";
import { useDebounce } from "~/modules/Search/composables/useDebounce";
import { catalogApiService } from "~/modules/Search/services/CatalogApiService";
import usePagination from "~/modules/Search/composables/usePagination";
import useSEO from "~/modules/Search/composables/useSEO";
import useSearchNavigation from "~/modules/Search/composables/useSearchNavigation";
import type { H3Error } from "h3";

export interface ICatalogState {
  listingsList: IListingCatalogResponse;
  sortBy:
    | "increase"
    | "decrease"
    | "popularity"
    | "sea-distance"
    | "last"
    | "early";
  selectedManagerId: number | null;
  bookingDTO: BookingInfoDTO;
  filtersDTO: FiltersDTO;
  loadingError: string | null;
}

export interface ICatalogMethods {
  createBookingDTO(
    query: IQueryBooking,
    citySlug: string | null,
  ): BookingInfoDTO;
  setFiltersDTO(filters: FiltersDTO): void;
  loadListings(): Promise<void>;
  fetchCatalog(): Promise<IListingCatalogResponse>;
  refreshListingList(): void;
}

export default function useCatalog() {
  // State management
  const bookingDTO = useState<BookingInfoDTO>("booking-dto");
  const filtersDTO = useState<FiltersDTO>("filtersDTO");
  const selectedManagerId = useState<number | null>(
    "selected-manager-id",
    () => null,
  );
  const loadingError = useState<string | null>("loadingError", () => null);

  const listingsListDefault: IListingCatalogResponse = {
    count: 0,
    listings: [],
  };

  const listingsList = useState<IListingCatalogResponse>(
    "catalog-page",
    () => listingsListDefault,
  );
  const sortBy = useState<
    "increase" | "decrease" | "popularity" | "sea-distance" | "last" | "early"
  >("sort-by", () => "popularity");

  // Composed functionality
  const pagination = usePagination();
  const seo = useSEO();
  const navigation = useSearchNavigation();

  // Methods
  function createBookingDTO(
    query: IQueryBooking,
    citySlug: string | null,
  ): BookingInfoDTO {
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
    listingsList.value.listings = [];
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

      listingsList.value.listings.push(...listings);
      listingsList.value.count = count;
      pagination.nextPage();

      // Check if we've loaded all available listings
      if (listingsList.value.listings.length >= count) {
        pagination.setHasMore(false);
      }
    } catch (error: any) {
      console.error("Ошибка при загрузке данных:", error);
      loadingError.value =
        error.data?.message || "Произошла ошибка при загрузке";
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
      listingsList.value.listings = listings;
      listingsList.value.count = count;
      pagination.nextPage();

      // Check if we have more listings to load
      if (listings.length >= count || listings.length === 0) {
        pagination.setHasMore(false);
      } else {
        pagination.setHasMore(true);
      }
    } catch (error) {
      console.error("Ошибка при загрузке данных:", error);
    } finally {
      pagination.setFiltering(false);
    }
  }, 400);

  // Computed values
  const listingsCountText = computed(() => {
    if (pagination.isLoading.value || pagination.isFiltering.value) {
      return "Загрузка вариантов жилья...";
    } else if (listingsList.value.count === 0) {
      return "Не найдено ни одного варианта жилья";
    } else {
      return `Найдено ${listingsList.value.count} вариантов жилья`;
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
    getSeoPage: seo.getSeoPage,
    setListingTypeSEOPage: seo.setListingTypeSEOPage,
    setCityListingTypeSEOPage: seo.setCityListingTypeSEOPage,

    // Navigation methods
    getRedirectPath: navigation.getRedirectPath,
    performNavigation: navigation.performNavigation,

    // Methods
    createBookingDTO,
    setFiltersDTO,
    loadListings,
    fetchCatalog,
    refreshListingList,
    debouncedRefreshListingList,
    updateListings: (newListings: typeof listingsList.value) => {
      listingsList.value = newListings;
    },
  };
}
