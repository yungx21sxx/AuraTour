export const USERS_TABLE_ROLES = [
  { value: 'TOURIST', title: 'Турист' },
  { value: 'LANDLORD', title: 'Отельер' },
  { value: 'MANAGER', title: 'Менеджер' },
  { value: 'ADMIN', title: 'Админ' },
] as const;

export const USERS_TABLE_SORT_FIELDS = [
  'fullName',
  'role',
  'bookingsCount',
  'confirmedBookingsCount',
  'confirmedBookingsSum',
  'listingsCount',
  'createdAt',
] as const;

export const USERS_TABLE_PAGE_SIZES = [20, 50, 100] as const;

export const USERS_TABLE_EMAIL_FILTERS = ['verified', 'unverified'] as const;

export const USERS_TABLE_ACCOUNT_FILTERS = ['temporary', 'regular'] as const;

export const USERS_TABLE_BOOKINGS_FILTERS = ['with', 'without'] as const;

export const USERS_TABLE_DEFAULT_PAGE_SIZE = 20 satisfies UsersTablePageSize;

export const USERS_TABLE_DEFAULT_SORT_FIELD = 'createdAt' satisfies UsersTableSortField;

export const USERS_TABLE_DEFAULT_SORT_ORDER = 'desc' satisfies UsersTableSortOrder;

export type UsersTableRole = (typeof USERS_TABLE_ROLES)[number]['value'];

export type UsersTableSortField = (typeof USERS_TABLE_SORT_FIELDS)[number];

export type UsersTableSortOrder = 'asc' | 'desc';

export type UsersTablePageSize = (typeof USERS_TABLE_PAGE_SIZES)[number];

export type UsersTableEmailFilter = (typeof USERS_TABLE_EMAIL_FILTERS)[number];

export type UsersTableAccountFilter = (typeof USERS_TABLE_ACCOUNT_FILTERS)[number];

export type UsersTableBookingsFilter = (typeof USERS_TABLE_BOOKINGS_FILTERS)[number];

export interface UsersTableItem {
  id: number;
  fullName: string;
  role: UsersTableRole;
  email: string | null;
  phone: string | null;
  emailVerified: boolean;
  isTemporary: boolean;
  createdAt: string;
  bookingsCount: number;
  confirmedBookingsCount: number;
  confirmedBookingsSum: number;
  listingsCount: number;
}

export interface UsersTableResponse {
  items: UsersTableItem[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}
