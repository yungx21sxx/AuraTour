<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import {
    USERS_TABLE_DEFAULT_PAGE_SIZE,
    USERS_TABLE_DEFAULT_SORT_FIELD,
    USERS_TABLE_DEFAULT_SORT_ORDER,
    USERS_TABLE_PAGE_SIZES,
    USERS_TABLE_ROLES,
    USERS_TABLE_SORT_FIELDS,
    type UsersTableAccountFilter,
    type UsersTableBookingsFilter,
    type UsersTableEmailFilter,
    type UsersTableResponse,
    type UsersTableRole,
    type UsersTableSortField,
    type UsersTableSortOrder,
  } from '#shared/types/response/users-table.response';
  import { mdiMagnify, mdiOpenInNew } from '@mdi/js';
  import { useQuery } from '@pinia/colada';
  import { computed, onScopeDispose, ref } from 'vue';
  import { VDataTableServer } from 'vuetify/components';
  import { apiFetch, readApiErrorMessage } from '~/common/api/client';
  import AdminPageHeader from '~/common/admin/AdminPageHeader.vue';
  import { formatDate } from '~/common/lib/dateUtils';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN],
  });

  interface TableSortItem {
    key: string;
    order?: 'asc' | 'desc' | boolean;
  }

  interface TableOptions {
    page: number;
    itemsPerPage: number;
    sortBy: TableSortItem[];
  }

  interface FilterOption<T extends string> {
    title: string;
    value: T;
  }

  const headers = [
    {
      title: '',
      key: 'open',
      align: 'center' as const,
      sortable: false,
      width: 56,
      maxWidth: '56px',
    },
    { title: 'ФИО', key: 'fullName', align: 'start' as const, sortable: true, minWidth: 240 },
    { title: 'Роль', key: 'role', align: 'start' as const, sortable: true, minWidth: 130 },
    { title: 'Брони', key: 'bookingsCount', align: 'end' as const, sortable: true, minWidth: 110 },
    {
      title: 'Подтверждено',
      key: 'confirmedBookingsCount',
      align: 'end' as const,
      sortable: true,
      minWidth: 150,
    },
    {
      title: 'Сумма подтверждённых',
      key: 'confirmedBookingsSum',
      align: 'end' as const,
      sortable: true,
      minWidth: 190,
    },
    {
      title: 'Объекты',
      key: 'listingsCount',
      align: 'end' as const,
      sortable: true,
      minWidth: 120,
    },
    {
      title: 'Регистрация',
      key: 'createdAt',
      align: 'start' as const,
      sortable: true,
      minWidth: 160,
    },
    { title: 'Статус', key: 'status', align: 'start' as const, sortable: false, minWidth: 180 },
  ];

  const roleOptions: FilterOption<UsersTableRole>[] = USERS_TABLE_ROLES.map((role) => ({
    title: role.title,
    value: role.value,
  }));

  const emailOptions: FilterOption<UsersTableEmailFilter>[] = [
    { title: 'Подтверждена', value: 'verified' },
    { title: 'Не подтверждена', value: 'unverified' },
  ];

  const accountOptions: FilterOption<UsersTableAccountFilter>[] = [
    { title: 'Временный', value: 'temporary' },
    { title: 'Обычный', value: 'regular' },
  ];

  const bookingsOptions: FilterOption<UsersTableBookingsFilter>[] = [
    { title: 'Есть брони', value: 'with' },
    { title: 'Нет броней', value: 'without' },
  ];

  const roleColors: Record<UsersTableRole, string> = {
    ADMIN: 'primary',
    MANAGER: 'info',
    LANDLORD: 'warning',
    TOURIST: 'secondary',
  };

  const page = ref(1);
  const itemsPerPage = ref<number>(USERS_TABLE_DEFAULT_PAGE_SIZE);
  const sortByItems = ref<Array<{ key: UsersTableSortField; order: UsersTableSortOrder }>>([
    { key: USERS_TABLE_DEFAULT_SORT_FIELD, order: USERS_TABLE_DEFAULT_SORT_ORDER },
  ]);
  const searchInput = ref<string | null>('');
  const appliedSearch = ref('');
  const selectedRole = ref<UsersTableRole | null>(null);
  const selectedEmail = ref<UsersTableEmailFilter | null>(null);
  const selectedAccount = ref<UsersTableAccountFilter | null>(null);
  const selectedBookings = ref<UsersTableBookingsFilter | null>(null);
  let searchTimeout: ReturnType<typeof setTimeout> | undefined;

  onScopeDispose(() => {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
  });

  const currencyFormatter = new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency: 'RUB',
    maximumFractionDigits: 0,
  });
  const numberFormatter = new Intl.NumberFormat('ru-RU');

  const activeSort = computed(
    () =>
      sortByItems.value[0] ?? {
        key: USERS_TABLE_DEFAULT_SORT_FIELD,
        order: USERS_TABLE_DEFAULT_SORT_ORDER,
      },
  );

  function isSortField(value: string): value is UsersTableSortField {
    return USERS_TABLE_SORT_FIELDS.some((field) => field === value);
  }

  function isPageSize(value: number): value is (typeof USERS_TABLE_PAGE_SIZES)[number] {
    return USERS_TABLE_PAGE_SIZES.some((size) => size === value);
  }

  function readSort(sortBy: TableSortItem[] | undefined): {
    key: UsersTableSortField;
    order: UsersTableSortOrder;
  } {
    const firstSort = sortBy?.[0];

    if (!firstSort || !isSortField(firstSort.key)) {
      return {
        key: USERS_TABLE_DEFAULT_SORT_FIELD,
        order: USERS_TABLE_DEFAULT_SORT_ORDER,
      };
    }

    const order: UsersTableSortOrder =
      firstSort.order === 'asc' || firstSort.order === true ? 'asc' : 'desc';

    return {
      key: firstSort.key,
      order,
    };
  }

  function buildQuery() {
    const sort = activeSort.value;

    return {
      page: page.value,
      pageSize: itemsPerPage.value,
      sortBy: sort.key,
      sortOrder: sort.order,
      ...(appliedSearch.value ? { search: appliedSearch.value } : {}),
      ...(selectedRole.value ? { role: selectedRole.value } : {}),
      ...(selectedEmail.value ? { emailVerified: selectedEmail.value } : {}),
      ...(selectedAccount.value ? { isTemporary: selectedAccount.value } : {}),
      ...(selectedBookings.value ? { hasBookings: selectedBookings.value } : {}),
    };
  }

  const usersQuery = useQuery({
    key: () => {
      const query = buildQuery();

      return [
        'admin',
        'users-table',
        query.page,
        query.pageSize,
        query.sortBy,
        query.sortOrder,
        query.search ?? '',
        query.role ?? '',
        query.emailVerified ?? '',
        query.isTemporary ?? '',
        query.hasBookings ?? '',
      ];
    },
    placeholderData: (previousData) => previousData,
    query: () =>
      apiFetch<UsersTableResponse>('/api/users/table', {
        query: buildQuery(),
      }),
  });

  const items = computed(() => usersQuery.data.value?.items ?? []);
  const totalCount = computed(() => usersQuery.data.value?.totalCount ?? 0);
  const isLoading = computed(() => usersQuery.isLoading.value);
  const errorMessage = computed(() => {
    if (!usersQuery.error.value) {
      return '';
    }

    return readApiErrorMessage(usersQuery.error.value, 'Не удалось загрузить пользователей');
  });
  const summary = computed(() => {
    if (isLoading.value && !usersQuery.data.value) {
      return 'Загружаем пользователей';
    }

    return `Найдено ${numberFormatter.format(totalCount.value)} ${usersCountWord(totalCount.value)}`;
  });

  function usersCountWord(count: number) {
    const absoluteCount = Math.abs(count);
    const mod10 = absoluteCount % 10;
    const mod100 = absoluteCount % 100;

    if (mod10 === 1 && mod100 !== 11) {
      return 'пользователь';
    }

    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
      return 'пользователя';
    }

    return 'пользователей';
  }

  function resetPage() {
    page.value = 1;
  }

  function onSearchInput(value: string | null) {
    searchInput.value = value;

    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }

    searchTimeout = setTimeout(() => {
      const nextSearch = (searchInput.value ?? '').trim();
      if (nextSearch === appliedSearch.value) {
        return;
      }

      appliedSearch.value = nextSearch;
      resetPage();
    }, 400);
  }

  function onRoleChange(value: UsersTableRole | null) {
    selectedRole.value = value;
    resetPage();
  }

  function onEmailChange(value: UsersTableEmailFilter | null) {
    selectedEmail.value = value;
    resetPage();
  }

  function onAccountChange(value: UsersTableAccountFilter | null) {
    selectedAccount.value = value;
    resetPage();
  }

  function onBookingsChange(value: UsersTableBookingsFilter | null) {
    selectedBookings.value = value;
    resetPage();
  }

  function onTableOptions(options: TableOptions) {
    const nextPageSize = isPageSize(options.itemsPerPage)
      ? options.itemsPerPage
      : USERS_TABLE_DEFAULT_PAGE_SIZE;
    const nextSort = readSort(options.sortBy);
    const currentSort = activeSort.value;
    const sortChanged = nextSort.key !== currentSort.key || nextSort.order !== currentSort.order;
    const pageSizeChanged = nextPageSize !== itemsPerPage.value;
    const nextPage = sortChanged || pageSizeChanged ? 1 : Math.max(1, options.page || 1);

    if (page.value !== nextPage) {
      page.value = nextPage;
    }

    if (itemsPerPage.value !== nextPageSize) {
      itemsPerPage.value = nextPageSize;
    }

    if (sortChanged) {
      sortByItems.value = [nextSort];
    }
  }

  function roleTitle(role: UsersTableRole) {
    return USERS_TABLE_ROLES.find((item) => item.value === role)?.title ?? role;
  }

  function formatCurrency(value: number) {
    return currencyFormatter.format(value);
  }

  function formatNumber(value: number) {
    return numberFormatter.format(value);
  }

  function formatCreatedAt(value: string) {
    return formatDate(new Date(value));
  }

  function userLink(userId: number) {
    return `/admin/user/${userId}`;
  }
</script>

<template>
  <div class="users-page">
    <div class="mb-6 flex flex-col gap-3">
      <AdminPageHeader />
      <p class="mb-0 text-sm leading-6 text-[#1b1b21]">{{ summary }}</p>
    </div>

    <v-text-field
      :model-value="searchInput"
      :prepend-inner-icon="mdiMagnify"
      label="Имя, телефон или email"
      variant="solo-filled"
      flat
      hide-details
      clearable
      rounded="lg"
      @update:model-value="onSearchInput"
    ></v-text-field>

    <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <v-select
        :model-value="selectedRole"
        :items="roleOptions"
        item-title="title"
        item-value="value"
        label="Роль"
        variant="solo-filled"
        flat
        hide-details
        clearable
        rounded="lg"
        @update:model-value="onRoleChange"
      ></v-select>

      <v-select
        :model-value="selectedEmail"
        :items="emailOptions"
        item-title="title"
        item-value="value"
        label="Почта"
        variant="solo-filled"
        flat
        hide-details
        clearable
        rounded="lg"
        @update:model-value="onEmailChange"
      ></v-select>

      <v-select
        :model-value="selectedAccount"
        :items="accountOptions"
        item-title="title"
        item-value="value"
        label="Аккаунт"
        variant="solo-filled"
        flat
        hide-details
        clearable
        rounded="lg"
        @update:model-value="onAccountChange"
      ></v-select>

      <v-select
        :model-value="selectedBookings"
        :items="bookingsOptions"
        item-title="title"
        item-value="value"
        label="Брони"
        variant="solo-filled"
        flat
        hide-details
        clearable
        rounded="lg"
        @update:model-value="onBookingsChange"
      ></v-select>
    </div>

    <v-alert v-if="errorMessage" class="mt-4" type="error" variant="tonal">
      {{ errorMessage }}
    </v-alert>

    <div class="users-table mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <v-data-table-server
        class="users-table__grid"
        density="comfortable"
        hover
        must-sort
        :headers="headers"
        :items="items"
        :items-length="totalCount"
        :items-per-page="itemsPerPage"
        :items-per-page-options="USERS_TABLE_PAGE_SIZES"
        items-per-page-text="На странице:"
        :loading="isLoading"
        :page="page"
        page-text="{0}–{1} из {2}"
        :sort-by="sortByItems"
        item-value="id"
        loading-text="Загружаем пользователей"
        no-data-text="По этим фильтрам пользователи не найдены"
        @update:options="onTableOptions"
      >
        <template #[`item.open`]="{ item }">
          <v-btn
            :to="userLink(item.id)"
            color="primary"
            variant="tonal"
            rounded="lg"
            size="small"
            :icon="mdiOpenInNew"
            aria-label="Открыть профиль"
          />
        </template>

        <template #[`item.fullName`]="{ item }">
          <div class="py-2">
            <NuxtLink class="users-table__name" :to="userLink(item.id)">
              {{ item.fullName }}
            </NuxtLink>
            <div class="users-table__meta">{{ item.phone || 'Телефон не указан' }}</div>
            <div class="users-table__meta">{{ item.email || 'Email не указан' }}</div>
          </div>
        </template>

        <template #[`item.role`]="{ item }">
          <v-chip :color="roleColors[item.role]" variant="tonal" size="small" rounded="lg">
            {{ roleTitle(item.role) }}
          </v-chip>
        </template>

        <template #[`item.bookingsCount`]="{ item }">
          <span class="users-table__number">{{ formatNumber(item.bookingsCount) }}</span>
        </template>

        <template #[`item.confirmedBookingsCount`]="{ item }">
          <span class="users-table__number">{{ formatNumber(item.confirmedBookingsCount) }}</span>
        </template>

        <template #[`item.confirmedBookingsSum`]="{ item }">
          <span class="users-table__sum">{{ formatCurrency(item.confirmedBookingsSum) }}</span>
        </template>

        <template #[`item.listingsCount`]="{ item }">
          <span class="users-table__number">{{ formatNumber(item.listingsCount) }}</span>
        </template>

        <template #[`item.createdAt`]="{ item }">
          <span>{{ formatCreatedAt(item.createdAt) }}</span>
        </template>

        <template #[`item.status`]="{ item }">
          <div class="flex flex-wrap gap-1 py-2 max-[960px]:flex-nowrap">
            <v-chip
              :color="item.emailVerified ? 'success' : 'warning'"
              variant="tonal"
              size="small"
              rounded="lg"
            >
              {{ item.emailVerified ? 'Почта подтверждена' : 'Почта не подтверждена' }}
            </v-chip>
            <v-chip
              v-if="item.isTemporary"
              color="secondary"
              variant="tonal"
              size="small"
              rounded="lg"
            >
              Временный
            </v-chip>
          </div>
        </template>

        <template #loading>
          <div class="d-flex justify-center py-10">
            <v-progress-circular indeterminate color="primary"></v-progress-circular>
          </div>
        </template>
      </v-data-table-server>
    </div>
  </div>
</template>

<style scoped>
  .users-page {
    min-height: 100%;
  }

  .users-table :deep(.users-table__grid table) {
    min-width: 1180px;
    border-collapse: separate;
    border-spacing: 0;
  }

  .users-table :deep(.users-table__grid thead th) {
    background: #f8fafc;
    color: #64748b;
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    border-bottom: 1px solid #e2e8f0;
    white-space: nowrap;
  }

  .users-table :deep(.users-table__grid th + th),
  .users-table :deep(.users-table__grid td + td) {
    border-left: 1px solid #f1f5f9;
  }

  .users-table :deep(.users-table__grid tbody td) {
    border-bottom: 1px solid #e2e8f0;
    vertical-align: middle;
    background: #fff;
  }

  .users-table :deep(.users-table__grid tbody tr:hover td) {
    background: #f8fafc;
  }

  .users-table :deep(.users-table__grid th:first-child),
  .users-table :deep(.users-table__grid td:first-child) {
    width: 56px;
    max-width: 56px;
    padding-inline: 8px;
  }

  .users-table :deep(.users-table__grid .v-data-table-footer) {
    border-top: 1px solid #e2e8f0;
    background: #fff;
    padding: 8px 12px;
  }

  .users-table__name {
    color: #0f172a;
    font-weight: 600;
    line-height: 1.3;
    text-decoration: none;
  }

  .users-table__name:hover,
  .users-table__name:focus-visible {
    color: rgb(var(--v-theme-primary));
  }

  .users-table__meta {
    margin-top: 2px;
    color: #64748b;
    font-size: 12px;
    line-height: 1.3;
  }

  .users-table__number,
  .users-table__sum {
    font-variant-numeric: tabular-nums;
    color: #0f172a;
  }

  .users-table__sum {
    font-weight: 600;
  }

  @media (max-width: 960px) {
    .users-table :deep(.users-table__grid table) {
      width: max-content;
      min-width: 100%;
    }

    .users-table :deep(.users-table__grid th),
    .users-table :deep(.users-table__grid td) {
      width: max-content !important;
      min-width: max-content !important;
      max-width: none !important;
      white-space: nowrap;
    }

    .users-table :deep(.users-table__grid th:first-child),
    .users-table :deep(.users-table__grid td:first-child) {
      width: 56px !important;
      min-width: 56px !important;
      max-width: 56px !important;
    }
  }
</style>
