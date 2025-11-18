import type { TSearchType } from '~/modules/Search/types/search.types';
import useMapCatalog from '~/modules/Search/composables/useMapCatalog';

export interface ISearchPageState {
  currentView: 'list' | 'map';
  isLoading: boolean;
  error: string | null;
  searchType: TSearchType;
  mapKey: number;
}

export interface ISearchPageMethods {
  setCurrentView(view: 'list' | 'map'): void;
  setLoading(loading: boolean): void;
  setError(error: string | null): void;
  refreshMapKey(): void;
  resetState(): void;
}

export default function useSearchPageState(initialSearchType: TSearchType = 'ALL') {
  // State management
  const currentView = useState<'list' | 'map'>('search-page-view', () => 'list');
  const isLoading = useState<boolean>('search-page-loading', () => false);
  const error = useState<string | null>('search-page-error', () => null);
  const searchType = useState<TSearchType>('search-page-type', () => initialSearchType);
  const mapKey = useState<number>('search-map-key', () => Date.now());

  // Map catalog integration
  const { mapCatalogIsOpen, mapModalIsOpen } = useMapCatalog();

  // Methods
  const setCurrentView = (view: 'list' | 'map') => {
    currentView.value = view;
  };

  const setLoading = (loading: boolean) => {
    isLoading.value = loading;
  };

  const setError = (errorMessage: string | null) => {
    error.value = errorMessage;
  };

  const refreshMapKey = () => {
    mapKey.value = Date.now();
  };

  const resetState = () => {
    setCurrentView('list');
    setLoading(false);
    setError(null);
    refreshMapKey();
  };

  // Watch for map catalog changes
  watch(mapCatalogIsOpen, (isOpen) => {
    if (isOpen) {
      setCurrentView('map');
      refreshMapKey();
    } else {
      setCurrentView('list');
    }
  });

  // Computed properties
  const isMapView = computed(() => currentView.value === 'map' || mapCatalogIsOpen.value);
  const isListView = computed(() => currentView.value === 'list' && !mapCatalogIsOpen.value);

  const hasError = computed(() => error.value !== null);

  const canShowContent = computed(() => !isLoading.value && !hasError.value);

  const shouldShowMapModal = computed(() => mapModalIsOpen.value);

  // State summary for debugging
  const stateDebugInfo = computed(() => ({
    currentView: currentView.value,
    isLoading: isLoading.value,
    error: error.value,
    searchType: searchType.value,
    mapKey: mapKey.value,
    isMapView: isMapView.value,
    isListView: isListView.value,
    hasError: hasError.value,
    canShowContent: canShowContent.value,
  }));

  return {
    // State (readonly)
    currentView: readonly(currentView),
    isLoading: readonly(isLoading),
    error: readonly(error),
    searchType: readonly(searchType),
    mapKey: readonly(mapKey),

    // Computed properties
    isMapView,
    isListView,
    hasError,
    canShowContent,
    shouldShowMapModal,
    stateDebugInfo,

    // Methods
    setCurrentView,
    setLoading,
    setError,
    refreshMapKey,
    resetState,
  };
}
