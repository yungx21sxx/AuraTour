import { ref } from 'vue';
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

export default function useStatisticsCities() {
  const citiesData = ref<StatisticsCity[]>([]);
  const allStatistics = ref<StatisticsMetrics>({ ...emptyStatistics });
  const summaryCharts = ref<StatisticsMonthlyPoint[]>([]);
  const citiesLoading = ref(false);

  async function fetchCitiesStatistics(dateRangeBody: StatisticsDateRangeRequest = {}) {
    citiesLoading.value = true;

    try {
      const [citiesResponse, summaryResponse, chartsResponse] = await Promise.all([
        $fetch<StatisticsCitiesResponse>('/api/statistics/cities', {
          method: 'POST',
          body: dateRangeBody,
        }),
        $fetch<StatisticsSummaryResponse>('/api/statistics/summary', {
          method: 'POST',
          body: dateRangeBody,
        }),
        $fetch<StatisticsSummaryChartsResponse>('/api/statistics/summary-chart', {
          method: 'POST',
          body: dateRangeBody,
        }),
      ]);

      citiesData.value = citiesResponse.cities;
      allStatistics.value = summaryResponse.allStatistics;
      summaryCharts.value = chartsResponse.charts;
    } catch (error) {
      console.error('Ошибка при загрузке статистики по городам:', error);
      citiesData.value = [];
      allStatistics.value = { ...emptyStatistics };
      summaryCharts.value = [];
    } finally {
      citiesLoading.value = false;
    }
  }

  return {
    allStatistics,
    citiesData,
    citiesLoading,
    fetchCitiesStatistics,
    summaryCharts,
  };
}
