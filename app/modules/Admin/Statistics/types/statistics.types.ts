export interface StatisticsMetrics {
  submits: number;
  bookings: number;
  whatsup: number;
  revenue: number;
}

export interface StatisticsListingTypeMetrics {
  listingType: string;
  metrics: StatisticsMetrics;
}

export interface StatisticsCity {
  cityName: string;
  metrics: StatisticsMetrics;
  listingTypes: StatisticsListingTypeMetrics[];
}

export interface StatisticsListingsItem {
  id: number | string;
  title: string;
  views: number;
  favorites: number;
  submits: number;
  bookings: number;
  revenue: number;
  whatsup: number;
}

export interface StatisticsDateRange {
  start: Date | null;
  end: Date | null;
}

export interface StatisticsDateRangeRequest {
  startDate?: string;
  endDate?: string;
}

export interface StatisticsListingsResponse {
  data: StatisticsListingsItem[];
  pagination: {
    page: number;
    itemsPerPage: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface StatisticsCitiesResponse {
  cities: StatisticsCity[];
}

export interface StatisticsSummaryResponse {
  allStatistics: StatisticsMetrics;
}

export interface StatisticsMonthlyPoint extends StatisticsMetrics {
  month: string;
  label: string;
}

export interface StatisticsSummaryChartsResponse {
  charts: StatisticsMonthlyPoint[];
}

export type StatisticsSortOrder = 'asc' | 'desc';

export interface StatisticsTableSortItem {
  key: string;
  order?: StatisticsSortOrder | boolean;
}

export interface StatisticsTableOptions {
  page: number;
  itemsPerPage: number;
  sortBy: StatisticsTableSortItem[];
}

export interface StatisticsTableHeader {
  title: string;
  key: string;
  align: 'start' | 'end' | 'center';
  sortable?: boolean;
}
