import { useQuery } from '@pinia/colada';
import { computed, type MaybeRefOrGetter, toValue } from 'vue';
import { apiFetch } from '~/common/api/client';
import type {
  StatisticsCitiesResponse,
  StatisticsCity,
  StatisticsDateRangeRequest,
  StatisticsMetrics,
  StatisticsMonthlyPoint,
  StatisticsSummaryChartsResponse,
  StatisticsSummaryResponse,
} from '~/modules/Admin/Statistics/types/statistics.types';

const emptyStatistics: StatisticsMetrics = {
  submits: 0,
  bookings: 0,
  whatsup: 0,
  revenue: 0,
};

export default function useStatisticsCities(
  dateRangeBody: MaybeRefOrGetter<StatisticsDateRangeRequest>,
) {
  const citiesQuery = useQuery({
    key: () => {
      const requestDateRange = toValue(dateRangeBody);

      return [
        'statistics',
        'cities-summary',
        requestDateRange.startDate ?? null,
        requestDateRange.endDate ?? null,
      ];
    },
    query: async () => {
      const requestDateRange = toValue(dateRangeBody);
      const [citiesResponse, summaryResponse, chartsResponse] = await Promise.all([
        apiFetch<StatisticsCitiesResponse>('/api/statistics/cities', {
          method: 'POST',
          body: requestDateRange,
        }),
        apiFetch<StatisticsSummaryResponse>('/api/statistics/summary', {
          method: 'POST',
          body: requestDateRange,
        }),
        apiFetch<StatisticsSummaryChartsResponse>('/api/statistics/summary-chart', {
          method: 'POST',
          body: requestDateRange,
        }),
      ]);

      return {
        cities: citiesResponse.cities,
        allStatistics: summaryResponse.allStatistics,
        charts: chartsResponse.charts,
      };
    },
  });

  return {
    allStatistics: computed(() => citiesQuery.data.value?.allStatistics ?? { ...emptyStatistics }),
    citiesData: computed<StatisticsCity[]>(() => citiesQuery.data.value?.cities ?? []),
    citiesLoading: citiesQuery.isPending,
    refreshCitiesStatistics: citiesQuery.refetch,
    summaryCharts: computed<StatisticsMonthlyPoint[]>(() => citiesQuery.data.value?.charts ?? []),
  };
}
