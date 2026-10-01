import { computed } from 'vue';
import useStatisticsCities from '~/modules/Admin/Statistics/composables/useStatisticsCities';
import useStatisticsDateRange from '~/modules/Admin/Statistics/composables/useStatisticsDateRange';
import useStatisticsListings from '~/modules/Admin/Statistics/composables/useStatisticsListings';

export default function useStatisticsPage() {
  const dateRangeState = useStatisticsDateRange();
  const requestDateRange = computed(() => dateRangeState.getRequestDateRange());

  const citiesState = useStatisticsCities(requestDateRange);
  const listingsState = useStatisticsListings(requestDateRange);

  return {
    ...dateRangeState,
    ...citiesState,
    ...listingsState,
    loadListings: listingsState.loadItems,
  };
}
