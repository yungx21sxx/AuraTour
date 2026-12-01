<script setup lang="ts">
import { SCOPES } from '#shared/auth/scopes';
import type {
AdminListingPriceCoverage,
AdminListingTableItem,
AdminListingTableResponse,
} from '#shared/types/response/listing.response';
import type { ManagerOption } from '#shared/types/response/listing-update-data.response';
    import { computed, onScopeDispose, ref, watch } from 'vue';
  import { apiFetch } from '~/common/api/client';
  import useSearch from '~/common/stores/useSearchInitData';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });

  type SortOrder = 'asc' | 'desc';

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
  const pageSizeItems = [
    { label: '20', value: 20 },
    { label: '50', value: 50 },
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
  const cityItems = computed(() =>
    search.cities.value.map((city) => ({ label: city.cityName, value: city.id })),
  );
  const housingTypeItems = computed(() =>
    search.listingTypes.value.map((type) => ({ label: type.name, value: type.id })),
  );
  const managerSelectItems = computed(() =>
    managerOptions.value.map((manager) => ({ label: manager.fullName, value: manager.id })),
  );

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
  const pageRangeLabel = computed(() => {
    if (!totalCount.value) {
      return '0–0 из 0';
    }

    const from = (page.value - 1) * pageSize.value + 1;
    const to = Math.min(page.value * pageSize.value, totalCount.value);

    return `${from}–${to} из ${totalCount.value}`;
  });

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

  function toggleSort(key: string) {
    if (sortBy.value === key) {
      sortOrder.value = sortOrder.value === 'asc' ? 'desc' : 'asc';
      return;
    }

    sortBy.value = key;
    sortOrder.value = 'asc';
  }

  function onPageSizeChange(value: number | string) {
    const nextPageSize = Number(value) === 50 ? 50 : 20;

    if (nextPageSize === pageSize.value) {
      return;
    }

    pageSize.value = nextPageSize;
    page.value = 1;
  }

  function onCityChange(value: number | null | undefined) {
    selectedCityId.value = value ?? null;
  }

  function onSourceChange(value: string | null) {
    selectedSourceType.value = value === 'MANUAL' || value === 'ALEAN' ? value : null;
  }

  function onManagerChange(value: number | 'none' | null | undefined) {
    selectedManagerId.value = value ?? null;
  }

  function onHousingTypeChange(value: number | null | undefined) {
    selectedHousingTypeId.value = value ?? null;
  }

  function onPricePeriodsChange(value: string | null) {
    selectedPricePeriods.value = value === 'with' || value === 'without' ? value : null;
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
    <UFormField label="Название объекта">
      <UInput v-model="searchInput" class="w-full">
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
            @click="searchInput = ''"
          >
            <UIcon name="i-lucide-x" class="size-3.5" />
          </UButton>
        </template>
      </UInput>
    </UFormField>

    <div class="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
      <UFormField label="Город">
        <USelectMenu
          :model-value="selectedCityId ?? undefined"
          :items="cityItems"
          value-key="value"
          label-key="label"
          clear
          class="w-full"
          @update:model-value="onCityChange"
        />
      </UFormField>
      <UFormField label="Тип объекта">
        <USelectMenu
          :model-value="selectedSourceType ?? undefined"
          :items="sourceOptions"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="onSourceChange"
        />
      </UFormField>
      <UFormField label="Менеджер">
        <USelectMenu
          :model-value="selectedManagerId ?? undefined"
          :items="managerSelectItems"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="onManagerChange"
        />
      </UFormField>
      <UFormField label="Тип жилья">
        <USelectMenu
          :model-value="selectedHousingTypeId ?? undefined"
          :items="housingTypeItems"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="onHousingTypeChange"
        />
      </UFormField>
      <UFormField label="Периоды цен">
        <USelectMenu
          :model-value="selectedPricePeriods ?? undefined"
          :items="pricePeriodOptions"
          value-key="value"
          label-key="label"
          :search-input="false"
          clear
          class="w-full"
          @update:model-value="onPricePeriodsChange"
        />
      </UFormField>
    </div>

    <div class="mt-4 overflow-hidden rounded-[28px] border border-neutral-200 bg-white shadow-sm">
      <div
        v-if="listingsQuery.isPending.value && listings.length"
        class="h-1 animate-pulse bg-primary-200"
      ></div>
      <div class="overflow-x-auto">
        <table class="w-full min-w-[1280px] text-sm">
          <thead class="bg-neutral-50 text-left">
            <tr>
              <th v-for="header in headers" :key="header.key" class="px-3 py-2 whitespace-nowrap">
                <button
                  v-if="header.sortable"
                  type="button"
                  class="inline-flex items-center gap-1"
                  @click="toggleSort(header.key)"
                >
                  {{ header.title }}
                  <UIcon
                    v-if="sortBy === header.key"
                    :name="sortOrder === 'asc' ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
                    class="size-4"
                  />
                </button>
                <span v-else>{{ header.title }}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!listings.length">
              <td :colspan="headers.length" class="border-t border-neutral-200 px-3 py-10 text-center">
                <template v-if="listingsQuery.isPending.value">
                  <div
                    class="mx-auto size-8 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700"
                    role="status"
                    aria-label="Загружаем объекты..."
                  ></div>
                  <p class="mt-2">Загружаем объекты...</p>
                </template>
                <template v-else>Объекты не найдены</template>
              </td>
            </tr>
            <tr
              v-for="item in listings"
              :key="item.id"
              class="border-t border-neutral-200 hover:bg-neutral-50"
            >
              <td class="px-3 py-2">
                <span class="font-medium text-slate-700">{{ item.cid || item.id }}</span>
              </td>
              <td class="px-3 py-2">
                <div class="min-w-[220px] py-2">
                  <NuxtLink class="font-semibold text-slate-900" :to="listingPagePath(item)">
                    {{ item.title }}
                  </NuxtLink>
                </div>
              </td>
              <td class="px-3 py-2">{{ formatCreatedAt(item.createdAt) }}</td>
              <td class="px-3 py-2">{{ item.city }}</td>
              <td class="px-3 py-2">{{ item.address }}</td>
              <td class="px-3 py-2">
                <UBadge
                  :color="item.sourceType === 'ALEAN' ? 'secondary' : 'primary'"
                  variant="soft"
                  size="sm"
                >
                  {{ sourceLabels[item.sourceType] }}
                </UBadge>
              </td>
              <td class="px-3 py-2">{{ item.housingType }}</td>
              <td class="px-3 py-2">
                <span class="font-medium text-slate-900">{{ formatPrice(item.minPrice) }}</span>
              </td>
              <td class="px-3 py-2">
                <span v-if="item.priceCoverage" class="whitespace-nowrap">
                  {{ formatCoverage(item.priceCoverage) }}
                </span>
                <span v-else class="text-slate-400">Периодов нет</span>
              </td>
              <td class="px-3 py-2">
                <NuxtLink
                  v-if="item.manager"
                  class="font-medium text-primary-700"
                  :to="`/admin/user/${item.manager.id}`"
                >
                  {{ item.manager.name }}
                </NuxtLink>
                <span v-else class="text-slate-400">Не назначен</span>
              </td>
              <td class="px-3 py-2">
                <NuxtLink
                  v-if="item.owner"
                  class="font-medium text-primary-700"
                  :to="`/admin/user/${item.owner.id}`"
                >
                  {{ item.owner.name }}
                </NuxtLink>
                <span v-else class="text-slate-400">Не указан</span>
              </td>
              <td class="px-3 py-2">
                <div class="flex justify-end">
                  <UBadge color="warning" variant="soft" size="sm">
                    {{ formatScore(item.score) }}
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
              :model-value="pageSize"
              :items="pageSizeItems"
              value-key="value"
              label-key="label"
              class="w-20"
              @update:model-value="onPageSizeChange"
            />
          </div>
          <UPagination v-model:page="page" :items-per-page="pageSize" :total="totalCount" />
        </div>
      </div>
    </div>
  </div>
</template>
