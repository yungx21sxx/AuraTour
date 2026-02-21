import type { TSearchType } from '~/modules/Search/types/search.types';
import type { IQueryBooking } from '~/modules/Booking/types/query.types';
import type { FiltersDTO } from '~/modules/Search/types/dto.types';
import { useBookingData } from '~/modules/Booking/composables/useBookingData';

import { useBookingQueryUtils } from '~/modules/Booking/composables/useBookingQueryUtils';
import { BookingService } from '~/modules/Booking/services/BookingService';
import useCatalog from '~/modules/Search/composables/useCatalog';
import useFilters from '~/modules/Search/composables/useFilters';
import useSearch from '~/modules/Booking/composables/useSearch';

export default function useSearchPageInit() {
  const route = useRoute();
  const bookingData = useBookingData();
  const catalog = useCatalog();
  const filters = useFilters();
  const bookingService = new BookingService();
  const { searchData } = useSearch();
  const { parseBookingRouteQuery } = useBookingQueryUtils();

  // State
  const isInitialized = useState<boolean>('search-page-initialized', () => false);
  const initError = useState<string | null>('search-page-init-error', () => null);

  // Route parameters
  const citySlug = computed(() => (route.params.citySlug as string) || null);
  const typeSlug = computed(() => (route.params.typeSlug as string) || null);

  // Parsed parameters
  const bookingParameters = useState<IQueryBooking | null>('booking-parameters', () => null);
  const parsedFilterParams = useState<FiltersDTO | null>('parsed-filter-params', () => null);

  // Helper function to set city by slug
  function setChosenCityBySlug(slug: string | null) {
    if (!slug) return;

    const selectedCity = searchData.value.cities.find((city) => city.slug === slug);

    bookingData.setSelectedCity(selectedCity ?? null);
  }

  function getChosenTypeBySlug(slug: string) {
    return searchData.value.listingTypes.find((type) => type.slug === slug);
  }

  function initializeSearchPage() {
    try {
      isInitialized.value = false;
      initError.value = null;

      // Parse route query
      const query = { ...route.query };
      bookingParameters.value = parseBookingRouteQuery(query);
      parsedFilterParams.value = filters.parseQueryParams(query);
      if (typeSlug.value) {
        const selectedListingType = getChosenTypeBySlug(typeSlug.value);
        if (selectedListingType) {
          bookingData.setSelectedListingType(selectedListingType);
          parsedFilterParams.value.housingTypesId = [selectedListingType.id];
        }
      }

      // Set chosen city
      setChosenCityBySlug(citySlug.value);

      // Set booking query using BookingService
      bookingService.setBookingFromQuery(query);

      bookingData.setBookingDates(
        bookingParameters.value.checkIn,
        bookingParameters.value.checkOut,
      );

      // Create booking DTO
      catalog.createBookingDTO(bookingParameters.value, citySlug.value);

      // Set up type-specific filters
      handleTypeSlugFilters();

      catalog.setFiltersDTO(parsedFilterParams.value);
      filters.setFiltersFromQuery(parsedFilterParams.value);

      isInitialized.value = true;
    } catch (error) {
      console.error('Ошибка при инициализации страницы поиска:', error);
      initError.value = error instanceof Error ? error.message : 'Неизвестная ошибка';
    }
  }

  function handleTypeSlugFilters(): void {
    if (typeSlug.value && parsedFilterParams.value) {
      const searchedType = getChosenTypeBySlug(typeSlug.value);
      if (searchedType) {
        parsedFilterParams.value.housingTypesId = [searchedType.id];
      }
    }
  }

  async function loadInitialData(): Promise<void> {
    if (!parsedFilterParams.value || !bookingParameters.value) {
      throw new Error('Параметры не инициализированы');
    }

    try {
      // Fetch booking filters
      await filters.fetchBookingFilters(
        bookingParameters.value,
        bookingData.selectedCity.value ? bookingData.selectedCity.value.id : null,
      );

      // Fetch initial catalog data
      const initialData = await catalog.fetchCatalog();

      // Initialize listings if data exists
      if (initialData && initialData.listings.length > 0) {
        catalog.listingsList.value = initialData.listings;
        catalog.listingsCount.value = initialData.count;
        catalog.currentPage.value = 2;
      }
    } catch (error) {
      console.error('Ошибка при загрузке начальных данных:', error);
      throw error;
    } finally {
      catalog.isFiltering.value = false;
    }
  }

  // Computed properties
  const canLoadData = computed(
    () =>
      isInitialized.value && parsedFilterParams.value !== null && bookingParameters.value !== null,
  );

  return {
    // State
    isInitialized: readonly(isInitialized),
    initError: readonly(initError),
    citySlug,
    typeSlug,
    bookingParameters: readonly(bookingParameters),
    parsedFilterParams: readonly(parsedFilterParams),
    canLoadData,

    // Methods
    initializeSearchPage,
    loadInitialData,
  };
}
