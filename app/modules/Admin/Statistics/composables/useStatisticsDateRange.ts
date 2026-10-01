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

  function getNormalizedDateRange(): StatisticsDateRange {
    const { start, end } = dateRange.value;

    if (!start || !end) {
      return {
        start,
        end,
      };
    }

    return start <= end
      ? { start, end }
      : {
          start: end,
          end: start,
        };
  }

  function formatStatisticsDate(date: Date | string): string {
    const dateObject = typeof date === 'string' ? new Date(date) : date;
    const year = dateObject.getFullYear();
    const month = String(dateObject.getMonth() + 1).padStart(2, '0');
    const day = String(dateObject.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function getRequestDateRange(): StatisticsDateRangeRequest {
    const normalizedRange = getNormalizedDateRange();

    if (!normalizedRange.start || !normalizedRange.end) {
      return {};
    }

    const startDate = formatStatisticsDate(normalizedRange.start);
    const endDate = formatStatisticsDate(normalizedRange.end);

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
    getNormalizedDateRange,
    getRequestDateRange,
    hasSelectedRange,
    resetDates,
  };
}
