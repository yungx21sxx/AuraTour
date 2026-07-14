import { computed, ref } from 'vue';
import type {
  StatisticsDateRange,
  StatisticsDateRangeRequest,
} from '~/modules/Admin/Statistics/types/statistics.types';

export default function useStatisticsDateRange() {
  const datePickerModal = ref(false);
  const dateRange = ref<StatisticsDateRange>({
    start: null,
    end: null,
  });

  function formatStatisticsDate(date: Date | string): string {
    const dateObject = typeof date === 'string' ? new Date(date) : date;
    const year = dateObject.getFullYear();
    const month = String(dateObject.getMonth() + 1).padStart(2, '0');
    const day = String(dateObject.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function getRequestDateRange(): StatisticsDateRangeRequest {
    if (!dateRange.value.start || !dateRange.value.end) {
      return {};
    }

    const startDate = formatStatisticsDate(dateRange.value.start);
    const endDate = formatStatisticsDate(dateRange.value.end);

    const parsedStartDate = new Date(startDate);
    const parsedEndDate = new Date(endDate);

    if (Number.isNaN(parsedStartDate.getTime()) || Number.isNaN(parsedEndDate.getTime())) {
      return {};
    }

    return {
      startDate,
      endDate,
    };
  }

  function resetDates() {
    dateRange.value = {
      start: null,
      end: null,
    };
  }

  const hasSelectedRange = computed(() => Boolean(dateRange.value.start && dateRange.value.end));

  return {
    datePickerModal,
    dateRange,
    formatStatisticsDate,
    getRequestDateRange,
    hasSelectedRange,
    resetDates,
  };
}
