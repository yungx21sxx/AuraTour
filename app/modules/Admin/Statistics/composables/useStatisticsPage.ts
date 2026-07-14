import { onMounted, watch } from 'vue';
import useStatisticsCities from '~/modules/Admin/Statistics/composables/useStatisticsCities';
import useStatisticsDateRange from '~/modules/Admin/Statistics/composables/useStatisticsDateRange';
import useStatisticsListings from '~/modules/Admin/Statistics/composables/useStatisticsListings';

export default function useStatisticsPage() {
  const dateRangeState = useStatisticsDateRange();
  const citiesState = useStatisticsCities();
  const listingsState = useStatisticsListings();

  function refreshCitiesStatistics() {
    const dateRangeBody = dateRangeState.getRequestDateRange();
    return citiesState.fetchCitiesStatistics(dateRangeBody);
  }

  function refreshListingsStatistics() {
    const dateRangeBody = dateRangeState.getRequestDateRange();
    return listingsState.reload(dateRangeBody);
  }

  function refreshStatistics() {
    refreshCitiesStatistics();
    refreshListingsStatistics();
  }

  async function loadListings(options: Parameters<typeof listingsState.loadItems>[0]) {
    await listingsState.loadItems(options, dateRangeState.getRequestDateRange());
  }

  watch(
    dateRangeState.dateRange,
    () => {
      refreshStatistics();
    },
    { deep: true },
  );

  onMounted(() => {
    refreshStatistics();
  });

  return {
    ...dateRangeState,
    ...citiesState,
    ...listingsState,
    loadListings,
    refreshCitiesStatistics,
    refreshListingsStatistics,
    refreshStatistics,
  };
}
