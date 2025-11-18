import type { IListingCatalogResponse } from '~/modules/Search/types/response.types';

export interface IPaginationState {
  currentPage: number;
  hasMore: boolean;
  isLoading: boolean;
  isFiltering: boolean;
}

export interface IPaginationMethods {
  nextPage(): void;
  resetPagination(): void;
  setLoading(loading: boolean): void;
  setFiltering(filtering: boolean): void;
  setHasMore(hasMore: boolean): void;
}

export default function usePagination() {
  const currentPage = useState<number>('current-page', () => 1);
  const hasMore = useState<boolean>('has-more-listings', () => true);
  const isLoading = useState<boolean>('isLoading', () => false);
  const isFiltering = useState<boolean>('filtering', () => false);

  const nextPage = () => {
    currentPage.value += 1;
  };

  const resetPagination = () => {
    currentPage.value = 1;
    hasMore.value = true;
  };

  const setLoading = (loading: boolean) => {
    isLoading.value = loading;
  };

  const setFiltering = (filtering: boolean) => {
    isFiltering.value = filtering;
  };

  const setHasMore = (hasMoreValue: boolean) => {
    hasMore.value = hasMoreValue;
  };

  const shouldLoadMore = computed(() => !isLoading.value && hasMore.value);

  return {
    // State
    currentPage,
    hasMore,
    isLoading,
    isFiltering,
    shouldLoadMore,

    // Methods
    nextPage,
    resetPagination,
    setLoading,
    setFiltering,
    setHasMore,
  };
}
