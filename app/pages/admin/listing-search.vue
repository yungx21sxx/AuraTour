<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import type {
    AdminListingPriceCoverage,
    AdminListingTableItem,
    AdminListingTableResponse,
  } from '#shared/types/response/listing.response';
  import type { ManagerOption } from '#shared/types/response/listing-update-data.response';
  import { mdiMagnify } from '@mdi/js';
  import { computed, onScopeDispose, ref, watch } from 'vue';
  import { VDataTableServer } from 'vuetify/components';
  import { apiFetch } from '~/common/api/client';
  import AdminPageHeader from '~/common/admin/AdminPageHeader.vue';
  import useSearch from '~/common/stores/useSearchInitData';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });

  type SortOrder = 'asc' | 'desc';

  interface TableSortItem {
    key: string;
    order?: SortOrder | boolean;
  }

  interface TableOptions {
    page: number;
    itemsPerPage: number;
    sortBy?: TableSortItem[];
  }

  const headers = [
    { title: 'ID / CID', key: 'code', sortable: true },
    { title: 'Заголовок', key: 'title', sortable: true },
    { title: 'Создан', key: 'createdAt', sortable: true },
    { title: 'Город', key: 'city', sortable: true },
    { title: 'Адрес', key: 'address', sortable: true },
    { title: 'Тип объекта', key: 'sourceType', sortable: true },
    { title: 'Тип жилья', key: 'housingType', sortable: true },
    { title: 'Мин. цена', key: 'minPrice', sortable: true },
    { title: 'Периоды цен', key: 'priceCoverage', sortable: false },
    { title: 'Менеджер', key: 'manager', sortable: true },
    { title: 'Владелец', key: 'owner', sortable: true },
    { title: 'Рейтинг', key: 'score', sortable: true },
  ];

  const sourceLabels: Record<string, string> = {
    MANUAL: 'Наш объект',
    ALEAN: 'Алеан',
  };

  const page = ref(1);
  const pageSize = ref(20);
  const sortBy = ref('createdAt');
  const sortOrder = ref<SortOrder>('desc');
  const searchInput = ref('');
  const appliedQuery = ref('');
  const selectedCityId = ref<number | null>(null);
  const selectedSourceType = ref<'MANUAL' | 'ALEAN' | null>(null);
  const selectedManagerId = ref<number | 'none' | null>(null);
  const selectedHousingTypeId = ref<number | null>(null);
  const selectedPricePeriods = ref<'with' | 'without' | null>(null);
  let searchTimer: ReturnType<typeof setTimeout> | undefined;

  onScopeDispose(() => {
    if (searchTimer) clearTimeout(searchTimer);
  });

  const search = useSearch();
  const sourceOptions = [
    { value: 'MANUAL', label: 'Наш объект' },
    { value: 'ALEAN', label: 'Алеан' },
  ];
  const pricePeriodOptions = [
    { value: 'with', label: 'Есть периоды' },
    { value: 'without', label: 'Нет периодов' },
  ];
  const seasonMonths = [
    'января',
    'февраля',
    'марта',
    'апреля',
    'мая',
    'июня',
    'июля',
    'августа',
    'сентября',
    'октября',
    'ноября',
    'декабря',
  ];

  const managersQuery = useQuery({
    key: () => ['admin', 'listing-search', 'managers'],
    query: () => apiFetch<ManagerOption[]>('/api/users/load-managers'),
    staleTime: 1000 * 60 * 10,
  });

  const managerOptions = computed(() => [
    { id: 'none' as const, fullName: 'Не назначен' },
    ...(managersQuery.data.value ?? []),
  ]);

  const priceFormatter = new Intl.NumberFormat('ru-RU');
  const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const listingsQuery = useQuery({
    key: () => [
      'admin',
      'listing-search',
      page.value,
      pageSize.value,
      sortBy.value,
      sortOrder.value,
      appliedQuery.value,
      selectedCityId.value ?? 'ALL',
      selectedSourceType.value ?? 'ALL',
      selectedManagerId.value ?? 'ALL',
      selectedHousingTypeId.value ?? 'ALL',
      selectedPricePeriods.value ?? 'ALL',
    ],
    query: () =>
      apiFetch<AdminListingTableResponse>('/api/listings/admin', {
        params: {
          page: page.value,
          pageSize: pageSize.value,
          sortBy: sortBy.value,
          sortOrder: sortOrder.value,
          ...(appliedQuery.value ? { q: appliedQuery.value } : {}),
          ...(selectedCityId.value !== null ? { cityId: selectedCityId.value } : {}),
          ...(selectedSourceType.value ? { sourceType: selectedSourceType.value } : {}),
          ...(selectedManagerId.value !== null ? { managerId: selectedManagerId.value } : {}),
          ...(selectedHousingTypeId.value !== null
            ? { housingTypeId: selectedHousingTypeId.value }
            : {}),
          ...(selectedPricePeriods.value ? { pricePeriods: selectedPricePeriods.value } : {}),
        },
      }),
  });

  const listings = computed(() => listingsQuery.data.value?.listings ?? []);
  const totalCount = computed(() => listingsQuery.data.value?.totalCount ?? 0);

  watch(searchInput, (value) => {
    if (searchTimer) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      appliedQuery.value = value.trim();
      page.value = 1;
    }, 300);
  });

  watch(
    [
      selectedCityId,
      selectedSourceType,
      selectedManagerId,
      selectedHousingTypeId,
      selectedPricePeriods,
    ],
    () => {
      page.value = 1;
    },
  );

  function onTableOptions(options: TableOptions) {
    page.value = options.page;
    pageSize.value = options.itemsPerPage;
    const sort = options.sortBy?.[0];
    sortBy.value = sort?.key || 'createdAt';
    sortOrder.value = sort?.order === 'asc' ? 'asc' : 'desc';
  }

  function formatPrice(value: number | null) {
    if (value == null) return 'Не указана';
    return `${priceFormatter.format(value)} ₽`;
  }

  function formatCreatedAt(value: string) {
    return dateFormatter.format(new Date(value));
  }

  function formatSeasonDate(day: number, month: number) {
    return `${day} ${seasonMonths[month - 1] ?? ''}`;
  }

  function formatCoverage(coverage: AdminListingPriceCoverage) {
    if (coverage.kind === 'season') {
      return `${formatSeasonDate(coverage.startDay, coverage.startMonth)} — ${formatSeasonDate(coverage.endDay, coverage.endMonth)}`;
    }

    return `${formatCreatedAt(coverage.start)} — ${formatCreatedAt(coverage.end)}`;
  }

  function listingPagePath(item: AdminListingTableItem) {
    if (item.sourceType === 'ALEAN' && item.cid) {
      return `/hotel/${item.cid}`;
    }

    return `/listing/${item.id}`;
  }

  function formatScore(value: number) {
    return value.toLocaleString('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }
</script>

<template>
  <div class="listings-search">
    <AdminPageHeader />

    <v-text-field
      v-model="searchInput"
      class="mt-6"
      :prepend-inner-icon="mdiMagnify"
      label="Название объекта"
      hide-details
      clearable
      variant="outlined"
    />

    <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
      <v-autocomplete
        v-model="selectedCityId"
        :items="search.cities.value"
        item-title="cityName"
        item-value="id"
        label="Город"
        hide-details
        clearable
      />
      <v-select
        v-model="selectedSourceType"
        :items="sourceOptions"
        item-title="label"
        item-value="value"
        label="Тип объекта"
        hide-details
        clearable
      />
      <v-select
        v-model="selectedManagerId"
        :items="managerOptions"
        item-title="fullName"
        item-value="id"
        label="Менеджер"
        hide-details
        clearable
      />
      <v-select
        v-model="selectedHousingTypeId"
        :items="search.listingTypes.value"
        item-title="name"
        item-value="id"
        label="Тип жилья"
        hide-details
        clearable
      />
      <v-select
        v-model="selectedPricePeriods"
        :items="pricePeriodOptions"
        item-title="label"
        item-value="value"
        label="Периоды цен"
        hide-details
        clearable
      />
    </div>

    <div class="mt-4 overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
      <v-data-table-server
        class="listings-table"
        density="comfortable"
        :headers="headers"
        :items="listings"
        :items-length="totalCount"
        :items-per-page="pageSize"
        :items-per-page-options="[20, 50]"
        :loading="listingsQuery.isPending.value"
        :page="page"
        :sort-by="[{ key: sortBy, order: sortOrder }]"
        item-value="id"
        items-per-page-text="На странице:"
        loading-text="Загружаем объекты..."
        no-data-text="Объекты не найдены"
        @update:options="onTableOptions"
      >
        <template #item.code="{ item }">
          <span class="font-medium text-slate-700">{{ item.cid || item.id }}</span>
        </template>

        <template #item.title="{ item }">
          <div class="min-w-[220px] py-2">
            <NuxtLink class="font-semibold text-slate-900" :to="listingPagePath(item)">
              {{ item.title }}
            </NuxtLink>
          </div>
        </template>

        <template #item.createdAt="{ item }">
          {{ formatCreatedAt(item.createdAt) }}
        </template>

        <template #item.sourceType="{ item }">
          <v-chip
            :color="item.sourceType === 'ALEAN' ? 'secondary' : 'primary'"
            variant="tonal"
            size="small"
            rounded="lg"
          >
            {{ sourceLabels[item.sourceType] }}
          </v-chip>
        </template>

        <template #item.housingType="{ item }">
          {{ item.housingType }}
        </template>

        <template #item.minPrice="{ item }">
          <span class="font-medium text-slate-900">{{ formatPrice(item.minPrice) }}</span>
        </template>

        <template #item.priceCoverage="{ item }">
          <span v-if="item.priceCoverage" class="whitespace-nowrap">
            {{ formatCoverage(item.priceCoverage) }}
          </span>
          <span v-else class="text-slate-400">Периодов нет</span>
        </template>

        <template #item.manager="{ item }">
          <NuxtLink
            v-if="item.manager"
            class="font-medium text-primary"
            :to="`/admin/user/${item.manager.id}`"
          >
            {{ item.manager.name }}
          </NuxtLink>
          <span v-else class="text-slate-400">Не назначен</span>
        </template>

        <template #item.owner="{ item }">
          <NuxtLink
            v-if="item.owner"
            class="font-medium text-primary"
            :to="`/admin/user/${item.owner.id}`"
          >
            {{ item.owner.name }}
          </NuxtLink>
          <span v-else class="text-slate-400">Не указан</span>
        </template>

        <template #item.score="{ item }">
          <div class="flex justify-end">
            <v-chip color="warning" variant="tonal" size="small" rounded="lg">
              {{ formatScore(item.score) }}
            </v-chip>
          </div>
        </template>

        <template #loading>
          <div class="flex items-center justify-center py-10">
            <v-progress-circular indeterminate color="primary" />
          </div>
        </template>
      </v-data-table-server>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .listings-search {
    :deep(.listings-table .v-table__wrapper) {
      background: rgba(248, 250, 252, 0.5);
    }

    :deep(.listings-table table) {
      min-width: 1280px;
    }

    :deep(.listings-table thead th) {
      background: #f8fafc;
      color: #64748b;
      font-size: 12px;
      font-weight: 700;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      border-bottom: 1px solid #e2e8f0;
      white-space: nowrap;
    }

    :deep(.listings-table tbody tr) {
      transition: background-color 0.2s ease;
    }

    :deep(.listings-table tbody tr:hover) {
      background: #f8fafc;
    }

    :deep(.listings-table tbody td) {
      border-bottom: 1px solid #f1f5f9;
      vertical-align: middle;
    }

    :deep(.listings-table .v-data-table-footer) {
      border-top: 1px solid #e2e8f0;
      background: #fff;
      padding: 12px 16px;
    }
  }
</style>
