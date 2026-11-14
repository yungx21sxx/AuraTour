import { useBookingQueryUtils } from '~/common/lib/useBookingQueryUtils';
import useSearch from '~/common/stores/useSearchInitData';
import { useBookingData } from '~/common/stores/useBookingData';
import { BookingService } from '~/common/services/BookingService';
import { useSearchStore } from '~/modules/Search/stores/useSearchStore';
import { parseFiltersQuery } from '~/modules/Search/utils/parseFiltersQuery';

export default function useSearchPageInit() {
  const route = useRoute();
  const search = useSearchStore();
  const bookingData = useBookingData();
  const bookingService = new BookingService();
  const { getCityBySlug, getListingTypeBySlug, loadSearchData } = useSearch();
  const { parseBookingRouteQuery } = useBookingQueryUtils();

  const isInitialized = ref(false);
  const initError = ref<string | null>(null);

  const citySlug = computed(() => (route.params.citySlug as string) || null);
  const typeSlug = computed(() => (route.params.typeSlug as string) || null);

  function setChosenCityBySlug(slug: string | null) {
    if (!slug) return;
    bookingData.setSelectedCity(getCityBySlug(slug));
  }

  async function initializeSearchPage() {
    try {
      isInitialized.value = false;
      initError.value = null;
      await loadSearchData();

      const query = { ...route.query };
      const bookingParameters = parseBookingRouteQuery(query);
      const filters = parseFiltersQuery(query);

      if (typeSlug.value) {
        const selectedListingType = getListingTypeBySlug(typeSlug.value);
        if (selectedListingType) {
          bookingData.setSelectedListingType(selectedListingType);
          filters.housingTypesId = [selectedListingType.id];
        }
      }

      setChosenCityBySlug(citySlug.value);
      bookingService.setBookingFromQuery(query);
      search.init({
        bookingQuery: bookingParameters,
        citySlug: citySlug.value,
        filters,
      });

      isInitialized.value = true;
    } catch (error) {
      console.error('Ошибка при инициализации страницы поиска:', error);
      initError.value = error instanceof Error ? error.message : 'Неизвестная ошибка';
    }
  }

  async function loadInitialData() {
    if (!search.bookingQuery) {
      throw new Error('Параметры не инициализированы');
    }

    await search.loadFilterOptions(bookingData.selectedCity ? bookingData.selectedCity.id : null);
    await search.loadFirstPage();
  }

  return {
    isInitialized,
    initError,
    citySlug,
    typeSlug,
    initializeSearchPage,
    loadInitialData,
  };
}
