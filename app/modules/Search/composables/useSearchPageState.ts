import type { TSearchType } from '~/modules/Search/types/search.types';
import useMapCatalog from '~/modules/Search/composables/useMapCatalog';

export default function useSearchPageState(initialSearchType: TSearchType = 'ALL') {
  // State management
  const currentView = useState<'list' | 'map'>('search-page-view', () => 'list');
  const isLoading = useState<boolean>('search-page-loading', () => false);
  const error = useState<string | null>('search-page-error', () => null);
  const searchType = useState<TSearchType>('search-page-type', () => initialSearchType);
  const mapKey = useState<number>('search-map-key', () => Date.now());

  // Map catalog integration
  const { mapModalIsOpen } = useMapCatalog();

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

  const hasError = computed(() => error.value !== null);

  const canShowContent = computed(() => !isLoading.value && !hasError.value);

  const shouldShowMapModal = computed(() => mapModalIsOpen.value);

  return {
    // State (readonly)
    currentView: readonly(currentView),
    isLoading: readonly(isLoading),
    error: readonly(error),
    searchType: readonly(searchType),
    mapKey: readonly(mapKey),
    hasError,
    canShowContent,
    shouldShowMapModal,

    // Methods
    setCurrentView,
    setLoading,
    setError,
    refreshMapKey,
    resetState,
  };
}
