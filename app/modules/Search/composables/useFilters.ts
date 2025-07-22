import type { IQueryBooking } from "~/modules/Booking/types/query.types";
import type {
  FiltersRefreshBookingInfoDTO,
  IFiltersInput,
} from "~/modules/Search/types/dto.types";
import type { FiltersDTO } from "#shared/types/dto/filters.dto";
import type { IFiltersResponse } from "~/modules/Search/types/response.types";
import type { LocationQuery } from "vue-router";
import {
  filtersApiService,
  type IFiltersBookingParams,
} from "~/modules/Search/services/FiltersApiService";
import { FILTERS_INIT_DATA } from "~/modules/Search/data/filters";
import { useDebounce } from "~/modules/Search/composables/useDebounce";

export interface IFiltersState {
  filtersInitData: IFiltersResponse;
  chosenFilters: IFiltersInput;
  filtersModalIsOpen: boolean;
}

export interface IFiltersMethods {
  fetchBookingFilters(
    query: IQueryBooking,
    cityId: number | null,
  ): Promise<void>;
  setFiltersFromQuery(filtersFromQuery: FiltersDTO): void;
  resetFilters(): void;
  encodeFiltersToQuery(filters: FiltersDTO): string;
  parseQueryParams(query: LocationQuery): FiltersDTO;
  performNavigation(): Promise<void>;
}

export default function useFilters() {
  // State management
  const filtersInitData = useState<IFiltersResponse>(
    "filters-init-data",
    () => FILTERS_INIT_DATA,
  );

  const chosenFilters = useState<IFiltersInput>("chosen-filters", () => ({
    priceRange: null,
    amenitiesId: [],
    foodsId: [],
    housingTypesId: [],
    minRoomCount: null,
    infrastructureId: [],
    listingTypes: [],
  }));

  const filtersModalIsOpen = useState<boolean>(
    "filters-modal-open",
    () => false,
  );

  // Helper functions
  function encodeFiltersToQuery(filters: FiltersDTO): string {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((item) => params.append(`${key}[]`, item.toString()));
      } else if (value !== null && value !== undefined) {
        params.set(key, value.toString());
      }
    });
    return params.toString();
  }

  function parseQueryParams(query: LocationQuery): FiltersDTO {
    const parseArrayParam = (
      param: string | string[] | undefined,
    ): number[] => {
      if (!param) return [];
      const array = Array.isArray(param) ? param : [param];
      return array.map(Number).filter((num) => !isNaN(num));
    };

    const parseNumberParam = (
      param: string | string[] | undefined,
    ): number | null => {
      if (!param) return null;
      const value = Array.isArray(param) ? param[0] : param;
      const parsed = parseInt(value);
      return isNaN(parsed) ? null : parsed;
    };

    const parseListingTypes = (
      param: string | string[] | undefined,
    ): ("ALEAN" | "MANUAL")[] => {
      if (!param) return [];
      const array = Array.isArray(param) ? param : [param];
      return array.filter(
        (type): type is "ALEAN" | "MANUAL" =>
          type === "ALEAN" || type === "MANUAL",
      );
    };

    return {
      priceFrom: parseNumberParam(query.priceFrom),
      priceTo: parseNumberParam(query.priceTo),
      amenitiesId: parseArrayParam(query.amenitiesId),
      foodsId: parseArrayParam(query.foodsId),
      housingTypesId: parseArrayParam(query.housingTypesId),
      minRoomCount: parseNumberParam(query.minRoomCount),
      infrastructureId: parseArrayParam(query.infrastructureId),
      listingTypes: parseListingTypes(query.listingTypes),
    };
  }

  async function fetchBookingFilters(
    query: IQueryBooking,
    cityId: number | null,
  ): Promise<void> {
    try {
      const params: IFiltersBookingParams = {
        cityId: cityId || null,
        checkIn: query.checkIn,
        checkOut: query.checkOut,
        peoples: query.adults,
      };

      const data = await filtersApiService.fetchFilters(params);

      if (data) {
        filtersInitData.value = data;
      }
    } catch (error) {
      console.error("Ошибка при загрузке фильтров:", error);
      // Keep default data on error
    }
  }

  function setFiltersFromQuery(filtersFromQuery: FiltersDTO): void {
    const { priceFrom, priceTo, minRoomCount, ...queryParams } =
      filtersFromQuery;

    chosenFilters.value = {
      priceRange: [
        priceFrom ?? filtersInitData.value?.priceFrom ?? 0,
        priceTo ?? filtersInitData.value?.priceTo ?? 10000,
      ],
      ...queryParams,
      minRoomCount: minRoomCount || 1,
    };
  }

  function resetFilters(): void {
    const { priceFrom, priceTo } = filtersInitData.value;

    chosenFilters.value = {
      amenitiesId: [],
      foodsId: [],
      housingTypesId: [],
      infrastructureId: [],
      priceRange: [priceFrom ?? 0, priceTo ?? 10000],
      minRoomCount: 1,
      listingTypes: [],
    };
  }

  function convertFiltersToDTO(): FiltersDTO {
    const filters = chosenFilters.value;

    return {
      priceFrom: filters.priceRange?.[0] ?? null,
      priceTo: filters.priceRange?.[1] ?? null,
      housingTypesId: filters.housingTypesId,
      amenitiesId: filters.amenitiesId,
      foodsId: filters.foodsId,
      minRoomCount: filters.minRoomCount,
      infrastructureId: filters.infrastructureId,
      listingTypes: filters.listingTypes,
    };
  }

  async function performNavigation(): Promise<void> {
    // Import here to avoid circular dependencies
    const { default: useCatalog } = await import(
      "~/modules/Search/composables/useCatalog"
    );
    const { default: useBooking } = await import(
      "~/modules/Booking/composables/useBooking"
    );
    const { default: useMapCatalog } = await import(
      "~/modules/Search/composables/useMapCatalog"
    );

    const catalog = useCatalog();
    const booking = useBooking();
    const mapCatalog = useMapCatalog();

    // Convert current filters to DTO
    const filtersDTO = convertFiltersToDTO();
    catalog.setFiltersDTO(filtersDTO);

    // Perform navigation
    await catalog.performNavigation(
      filtersDTO,
      booking.getBookingQueryLinkParameters.value,
    );

    // Refresh data
    catalog.refreshListingList();

    try {
      const { count, listings } = await catalog.fetchCatalog();
      catalog.listingsList.value.listings = listings;
      catalog.listingsList.value.count = count;
      catalog.currentPage.value = 2;
    } catch (error) {
      console.error("Ошибка при загрузке данных:", error);
    } finally {
      catalog.isFiltering.value = false;
    }

    // Refresh map data if needed
    if (mapCatalog.mapCatalogIsOpen.value || mapCatalog.mapModalIsOpen.value) {
      await refreshNuxtData("map-listings-list");
    }
  }

  // Debounced version for performance
  const debouncedPerformNavigation = useDebounce(performNavigation, 500);

  // Computed properties
  const isAnyFilterSelected = computed(() => {
    const filters = chosenFilters.value;
    const hasArrayFilter =
      filters.amenitiesId.length > 0 ||
      filters.foodsId.length > 0 ||
      filters.housingTypesId.length > 0 ||
      filters.infrastructureId.length > 0 ||
      filters.listingTypes.length > 0;

    const hasPriceFilter =
      filters.priceRange &&
      (filters.priceRange[0] !== filtersInitData.value?.priceFrom ||
        filters.priceRange[1] !== filtersInitData.value?.priceTo);

    const hasRoomFilter =
      filters.minRoomCount !== null && filters.minRoomCount !== 1;

    return hasArrayFilter || hasPriceFilter || hasRoomFilter;
  });

  const filtersCount = computed(() => {
    const filters = chosenFilters.value;
    let count = 0;

    if (filters.amenitiesId.length > 0) count++;
    if (filters.foodsId.length > 0) count++;
    if (filters.housingTypesId.length > 0) count++;
    if (filters.infrastructureId.length > 0) count++;
    if (filters.listingTypes.length > 0) count++;

    if (
      filters.priceRange &&
      (filters.priceRange[0] !== filtersInitData.value?.priceFrom ||
        filters.priceRange[1] !== filtersInitData.value?.priceTo)
    ) {
      count++;
    }

    if (filters.minRoomCount !== null && filters.minRoomCount !== 1) {
      count++;
    }

    return count;
  });

  return {
    // State
    filtersInitData: readonly(filtersInitData),
    chosenFilters,
    filtersModalIsOpen,

    // Computed
    isAnyFilterSelected,
    filtersCount,

    // Methods
    fetchBookingFilters,
    setFiltersFromQuery,
    resetFilters,
    encodeFiltersToQuery,
    parseQueryParams,
    performNavigation,
    debouncedPerformNavigation,
    convertFiltersToDTO,
  };
}
