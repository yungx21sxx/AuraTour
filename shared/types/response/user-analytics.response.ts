export interface UserActivityStats {
  bookingsCount: number;
  confirmedBookingsCount: number;
  confirmedBookingsSum: number;
  nightsCount: number;
  averageCheck: number;
  pendingCount: number;
  cancelledCount: number;
  upcomingCount: number;
  nextCheckIn: string | null;
  lastBookingAt: string | null;
  conversionRate: number | null;
  cancellationRate: number | null;
}

export interface UserAnalyticsMonth {
  label: string;
  confirmedSum: number;
  confirmedCount: number;
  profit: number;
}

export interface UserOwnerStats {
  listingsCount: number;
  bookingsCount: number;
  confirmedBookingsCount: number;
  confirmedBookingsSum: number;
  averageCheck: number;
  profit: number;
}

export interface UserManagerKpi extends UserActivityStats {
  listingsCount: number;
  processedCount: number;
  teamShareRate: number | null;
  profit: number;
  currentMonthSum: number;
  previousMonthSum: number;
  currentMonthProfit: number;
  previousMonthProfit: number;
  months: UserAnalyticsMonth[];
}

export interface UserAnalyticsResponse {
  guest: UserActivityStats;
  owner: UserOwnerStats | null;
  managerKpi: UserManagerKpi | null;
}
