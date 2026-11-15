import type {
  BookingSortField,
  BookingSortOrder,
  BookingSourceType,
  BookingStatus,
} from '#shared/types/response/booking.response';

export type ManagerFilterValue = number | 'none';
export type BookingListView = 'cards' | 'table';

export interface ManagerOption {
  id: ManagerFilterValue;
  fullName: string;
}

export interface BookingSortOption {
  value: string;
  label: string;
  sortBy: BookingSortField;
  sortOrder: BookingSortOrder;
}

export interface BookingStatusChoice {
  value: BookingStatus | null;
  label: string;
}

export interface BookingSourceOption {
  value: BookingSourceType;
  label: string;
}

export interface BookingListFilters {
  cityId: number | null;
  managerId: ManagerFilterValue | null;
  statuses: BookingStatus[];
  sortBy: BookingSortField;
  sortOrder: BookingSortOrder;
  guestQuery: string;
  listingId: number | null;
  sourceType: BookingSourceType | null;
  housingTypeId: number | null;
  checkInFrom: string;
  checkInTo: string;
}

export interface BookingListTableHeader {
  title: string;
  key: string;
  sortable: boolean;
  minWidth?: number;
  align?: 'start' | 'end';
}

export interface BookingListTableSort {
  key: string;
  order?: boolean | 'asc' | 'desc';
}

export interface BookingListTableOptions {
  page: number;
  itemsPerPage: number;
  sortBy?: BookingListTableSort[];
}
