export const usePagination = defineStore('pagination', () => {
  const currentPage = ref<number>(1);
  const hasMore = ref<boolean>(true);
  const isLoading = ref<boolean>(false);
  const isFiltering = ref<boolean>(false);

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
});
