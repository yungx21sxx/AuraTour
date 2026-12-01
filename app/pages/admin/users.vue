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
type UsersTablePageSize,
type UsersTableSortField,
type UsersTableSortOrder,
} from '#shared/types/response/users-table.response';
    import { useQuery } from '@pinia/colada';
  import { computed, onScopeDispose, ref } from 'vue';
  import { apiFetch, readApiErrorMessage } from '~/common/api/client';
  import { formatDate } from '~/common/lib/dateUtils';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN],
  });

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

  const roleColors: Record<UsersTableRole, 'primary' | 'info' | 'warning' | 'secondary'> = {
    ADMIN: 'primary',
    MANAGER: 'info',
    LANDLORD: 'warning',
    TOURIST: 'secondary',
  };

  const roleSelectItems = roleOptions.map((option) => ({
    label: option.title,
    value: option.value,
  }));
  const emailSelectItems = emailOptions.map((option) => ({
    label: option.title,
    value: option.value,
  }));
  const accountSelectItems = accountOptions.map((option) => ({
    label: option.title,
    value: option.value,
  }));
  const bookingsSelectItems = bookingsOptions.map((option) => ({
    label: option.title,
    value: option.value,
  }));
  const pageSizeItems = USERS_TABLE_PAGE_SIZES.map((size) => ({
    label: String(size),
    value: size,
  }));

  const page = ref(1);
  const itemsPerPage = ref<UsersTablePageSize>(USERS_TABLE_DEFAULT_PAGE_SIZE);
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
  const pageRangeLabel = computed(() => {
    if (!totalCount.value) {
      return '0–0 из 0';
    }

    const from = (page.value - 1) * itemsPerPage.value + 1;
    const to = Math.min(page.value * itemsPerPage.value, totalCount.value);

    return `${from}–${to} из ${totalCount.value}`;
  });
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

  function onRoleChange(value: UsersTableRole | null | undefined) {
    selectedRole.value = value ?? null;
    resetPage();
  }

  function onEmailChange(value: UsersTableEmailFilter | null | undefined) {
    selectedEmail.value = value ?? null;
    resetPage();
  }

  function onAccountChange(value: UsersTableAccountFilter | null | undefined) {
    selectedAccount.value = value ?? null;
    resetPage();
  }

  function onBookingsChange(value: UsersTableBookingsFilter | null | undefined) {
    selectedBookings.value = value ?? null;
    resetPage();
  }

  function toggleSort(key: string) {
    if (!isSortField(key)) {
      return;
    }

    const currentSort = activeSort.value;
    const order: UsersTableSortOrder =
      currentSort.key === key && currentSort.order === 'asc' ? 'desc' : 'asc';

    sortByItems.value = [{ key, order }];
    resetPage();
  }

  function onItemsPerPageChange(value: number | string) {
    const parsed = Number(value);
    const nextPageSize = isPageSize(parsed) ? parsed : USERS_TABLE_DEFAULT_PAGE_SIZE;

    if (nextPageSize === itemsPerPage.value) {
      return;
    }

    itemsPerPage.value = nextPageSize;
    resetPage();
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
      <p class="mb-0 text-sm leading-6 text-[#1b1b21]">{{ summary }}</p>
    </div>

    <UFormField label="Имя, телефон или email">
      <UInput
        :model-value="searchInput ?? ''"
        class="w-full"
        @update:model-value="onSearchInput"
      >
        <template #leading>
          <UIcon name="i-lucide-search" class="size-4" />
        </template>
        <template v-if="searchInput" #trailing>
          <UButton
            color="neutral"
            variant="ghost"
            size="xs"
            square
            aria-label="Очистить"
            @click="onSearchInput(null)"
          >
            <UIcon name="i-lucide-x" class="size-3.5" />
          </UButton>
        </template>
      </UInput>
    </UFormField>

    <div class="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <UFormField label="Роль">
        <USelectMenu
          :model-value="selectedRole ?? undefined"
          :items="roleSelectItems"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="onRoleChange"
        />
      </UFormField>

      <UFormField label="Почта">
        <USelectMenu
          :model-value="selectedEmail ?? undefined"
          :items="emailSelectItems"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="onEmailChange"
        />
      </UFormField>

      <UFormField label="Аккаунт">
        <USelectMenu
          :model-value="selectedAccount ?? undefined"
          :items="accountSelectItems"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="onAccountChange"
        />
      </UFormField>

      <UFormField label="Брони">
        <USelectMenu
          :model-value="selectedBookings ?? undefined"
          :items="bookingsSelectItems"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="onBookingsChange"
        />
      </UFormField>
    </div>

    <UAlert
      v-if="errorMessage"
      class="mt-4"
      color="error"
      variant="subtle"
      :description="errorMessage"
    />

    <div class="users-table mt-6 overflow-hidden rounded-2xl border border-neutral-200 bg-white">
      <div v-if="isLoading && items.length" class="h-1 animate-pulse bg-primary-200"></div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[1180px] text-sm max-[960px]:w-max">
          <thead class="bg-neutral-50 text-left">
            <tr>
              <th
                v-for="header in headers"
                :key="header.key"
                class="px-3 py-2 whitespace-nowrap"
                :class="{
                  'text-right': header.align === 'end',
                  'text-center': header.align === 'center',
                  'w-14': header.key === 'open',
                }"
              >
                <button
                  v-if="header.sortable"
                  type="button"
                  class="inline-flex items-center gap-1"
                  @click="toggleSort(header.key)"
                >
                  {{ header.title }}
                  <UIcon
                    v-if="activeSort.key === header.key"
                    :name="activeSort.order === 'asc' ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
                    class="size-4"
                  />
                </button>
                <span v-else>{{ header.title }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!items.length">
              <td :colspan="headers.length" class="border-t border-neutral-200 px-3 py-10 text-center">
                <template v-if="isLoading">
                  <div
                    class="mx-auto size-8 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700"
                    role="status"
                    aria-label="Загружаем пользователей"
                  ></div>
                  <p class="mt-2">Загружаем пользователей</p>
                </template>
                <template v-else>По этим фильтрам пользователи не найдены</template>
              </td>
            </tr>
            <tr v-for="item in items" :key="item.id" class="border-t border-neutral-200 hover:bg-neutral-50">
              <td class="w-14 px-3 py-2 text-center">
                <UButton
                  :to="userLink(item.id)"
                  color="primary"
                  variant="soft"
                  size="sm"
                  square
                  aria-label="Открыть профиль"
                >
                  <UIcon name="i-lucide-external-link" class="size-4" />
                </UButton>
              </td>
              <td class="px-3 py-2">
                <div class="py-2">
                  <NuxtLink class="users-table__name" :to="userLink(item.id)">
                    {{ item.fullName }}
                  </NuxtLink>
                  <div class="users-table__meta">{{ item.phone || 'Телефон не указан' }}</div>
                  <div class="users-table__meta">{{ item.email || 'Email не указан' }}</div>
                </div>
              </td>
              <td class="px-3 py-2">
                <UBadge :color="roleColors[item.role]" variant="soft" size="sm">
                  {{ roleTitle(item.role) }}
                </UBadge>
              </td>
              <td class="px-3 py-2 text-right">
                <span class="users-table__number">{{ formatNumber(item.bookingsCount) }}</span>
              </td>
              <td class="px-3 py-2 text-right">
                <span class="users-table__number">{{ formatNumber(item.confirmedBookingsCount) }}</span>
              </td>
              <td class="px-3 py-2 text-right">
                <span class="users-table__sum">{{ formatCurrency(item.confirmedBookingsSum) }}</span>
              </td>
              <td class="px-3 py-2 text-right">
                <span class="users-table__number">{{ formatNumber(item.listingsCount) }}</span>
              </td>
              <td class="px-3 py-2">
                <span>{{ formatCreatedAt(item.createdAt) }}</span>
              </td>
              <td class="px-3 py-2">
                <div class="flex flex-wrap gap-1 py-2 max-[960px]:flex-nowrap">
                  <UBadge
                    :color="item.emailVerified ? 'success' : 'warning'"
                    variant="soft"
                    size="sm"
                  >
                    {{ item.emailVerified ? 'Почта подтверждена' : 'Почта не подтверждена' }}
                  </UBadge>
                  <UBadge v-if="item.isTemporary" color="secondary" variant="soft" size="sm">
                    Временный
                  </UBadge>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="flex flex-col gap-3 border-t border-neutral-200 px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
        <p class="text-sm text-neutral-600">{{ pageRangeLabel }}</p>
        <div class="flex flex-wrap items-center gap-3">
          <div class="flex items-center gap-2 text-sm">
            <span>На странице:</span>
            <USelect
              :model-value="itemsPerPage"
              :items="pageSizeItems"
              value-key="value"
              label-key="label"
              class="w-20"
              @update:model-value="onItemsPerPageChange"
            />
          </div>
          <UPagination
            v-model:page="page"
            :items-per-page="itemsPerPage"
            :total="totalCount"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .users-page {
    min-height: 100%;
  }

  .users-table__name {
    color: #0f172a;
    font-weight: 600;
    line-height: 1.3;
    text-decoration: none;
  }

  .users-table__name:hover,
  .users-table__name:focus-visible {
    color: var(--color-primary-700);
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
</style>
