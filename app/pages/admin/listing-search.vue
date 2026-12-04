<script setup lang="ts">
import type { ManagerOption } from '#shared/types/response/listing-update-data.response'
import type { AdminListingTableResponse } from '#shared/types/response/listing.response'
import type { ListingSearchSortOrder } from '~/modules/Admin/ListingSearch/listingSearch.sort'
import { computed, onScopeDispose, watch } from 'vue'
import { SCOPES } from '#shared/auth/scopes'
import { apiFetch } from '~/common/api/client'
import useSearch from '~/common/stores/useSearchInitData'
import ListingSearchFilters from '~/modules/Admin/ListingSearch/components/ListingSearchFilters.vue'
import ListingSearchTable from '~/modules/Admin/ListingSearch/components/ListingSearchTable.vue'
import {
  listingSearchSortItems,

  listingSearchSortValue
} from '~/modules/Admin/ListingSearch/listingSearch.sort'
import { useListingSearchStore } from '~/modules/Admin/ListingSearch/stores/useListingSearchStore'

definePageMeta({
  layout: 'admin',
  requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER]
})

const listingSearch = useListingSearchStore()
let searchTimer: ReturnType<typeof setTimeout> | undefined

onScopeDispose(() => {
  if (searchTimer)
    clearTimeout(searchTimer)
})

const search = useSearch()
const sortItems = listingSearchSortItems()
const sourceItems = [
  { value: 'MANUAL' as const, label: 'Наш объект' },
  { value: 'ALEAN' as const, label: 'Алеан' }
]
const pricePeriodItems = [
  { value: 'with' as const, label: 'Есть периоды' },
  { value: 'without' as const, label: 'Нет периодов' }
]

const managersQuery = useQuery({
  key: () => ['admin', 'listing-search', 'managers'],
  query: () => apiFetch<ManagerOption[]>('/api/users/load-managers'),
  staleTime: 1000 * 60 * 10
})

const cityItems = computed(() =>
  search.cities.value.map(city => ({ label: city.cityName, value: city.id }))
)
const housingTypeItems = computed(() =>
  search.listingTypes.value.map(type => ({ label: type.name, value: type.id }))
)
const managerItems = computed(() => [
  { label: 'Не назначен', value: 'none' as const },
  ...(managersQuery.data.value ?? []).map((manager: ManagerOption) => ({
    label: manager.fullName,
    value: manager.id
  }))
])
const hasFilters = computed(() =>
  listingSearch.cityId !== null
  || listingSearch.sourceType !== null
  || listingSearch.managerId !== null
  || listingSearch.housingTypeId !== null
  || listingSearch.pricePeriods !== null
)
const sortSelectValue = computed(() =>
  listingSearchSortValue(listingSearch.sortBy, listingSearch.sortOrder)
)

const listingsQuery = useQuery({
  key: () => [
    'admin',
    'listing-search',
    listingSearch.page,
    listingSearch.pageSize,
    listingSearch.sortBy,
    listingSearch.sortOrder,
    listingSearch.appliedQuery,
    listingSearch.cityId ?? 'ALL',
    listingSearch.sourceType ?? 'ALL',
    listingSearch.managerId ?? 'ALL',
    listingSearch.housingTypeId ?? 'ALL',
    listingSearch.pricePeriods ?? 'ALL'
  ],
  query: () =>
    apiFetch<AdminListingTableResponse>('/api/listings/admin', {
      params: {
        page: listingSearch.page,
        pageSize: listingSearch.pageSize,
        sortBy: listingSearch.sortBy,
        sortOrder: listingSearch.sortOrder,
        ...(listingSearch.appliedQuery
          ? { q: listingSearch.appliedQuery }
          : {}),
        ...(listingSearch.cityId !== null
          ? { cityId: listingSearch.cityId }
          : {}),
        ...(listingSearch.sourceType
          ? { sourceType: listingSearch.sourceType }
          : {}),
        ...(listingSearch.managerId !== null
          ? { managerId: listingSearch.managerId }
          : {}),
        ...(listingSearch.housingTypeId !== null
          ? { housingTypeId: listingSearch.housingTypeId }
          : {}),
        ...(listingSearch.pricePeriods
          ? { pricePeriods: listingSearch.pricePeriods }
          : {})
      }
    })
})

const listings = computed(() => listingsQuery.data.value?.listings ?? [])
const totalCount = computed(() => listingsQuery.data.value?.totalCount ?? 0)

watch(() => listingSearch.searchInput, (value) => {
  if (searchTimer)
    clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    listingSearch.appliedQuery = value.trim()
    listingSearch.page = 1
  }, 300)
})

watch(
  () => [
    listingSearch.cityId,
    listingSearch.sourceType,
    listingSearch.managerId,
    listingSearch.housingTypeId,
    listingSearch.pricePeriods
  ],
  () => {
    listingSearch.page = 1
  }
)

function setSort(nextSortBy: string, nextSortOrder: ListingSearchSortOrder) {
  listingSearch.sortBy = nextSortBy
  listingSearch.sortOrder = nextSortOrder
  listingSearch.page = 1
}

function onSortSelect(value: string) {
  const [field, order] = value.split(':')
  if (!field)
    return
  setSort(field, order === 'asc'
    ? 'asc'
    : 'desc')
}

function onPageSizeChange(value: number) {
  if (value === listingSearch.pageSize)
    return
  listingSearch.pageSize = value
  listingSearch.page = 1
}

function resetFilters() {
  listingSearch.cityId = null
  listingSearch.sourceType = null
  listingSearch.managerId = null
  listingSearch.housingTypeId = null
  listingSearch.pricePeriods = null
}
</script>

<template>
  <div class="flex min-w-0 max-w-full flex-col gap-4">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-end">
      <UFormField label="Название объекта" class="min-w-0 flex-1">
        <UInput v-model="listingSearch.searchInput" class="w-full">
          <template #leading>
            <UIcon name="i-lucide-search" class="size-4" />
          </template>
          <template v-if="listingSearch.searchInput" #trailing>
            <UButton
              color="neutral"
              variant="ghost"
              size="xs"
              square
              aria-label="Очистить"
              @click="listingSearch.searchInput = ''"
            >
              <UIcon name="i-lucide-x" class="size-3.5" />
            </UButton>
          </template>
        </UInput>
      </UFormField>
      <UFormField label="Сортировка" class="w-full sm:w-72">
        <USelect
          :model-value="sortSelectValue"
          :items="sortItems"
          value-key="value"
          label-key="label"
          class="w-full"
          @update:model-value="onSortSelect"
        />
      </UFormField>
      <USlideover title="Отбор" side="right">
        <UButton
          class="shrink-0"

          icon="i-lucide-sliders-horizontal"
          label="Фильтры"
        />
        <template #body>
          <ListingSearchFilters
            v-model:city-id="listingSearch.cityId"
            v-model:source-type="listingSearch.sourceType"
            v-model:manager-id="listingSearch.managerId"
            v-model:housing-type-id="listingSearch.housingTypeId"
            v-model:price-periods="listingSearch.pricePeriods"
            :city-items="cityItems"
            :source-items="sourceItems"
            :manager-items="managerItems"
            :housing-type-items="housingTypeItems"
            :price-period-items="pricePeriodItems"
            :has-filters="hasFilters"
            @reset="resetFilters"
          />
        </template>
      </USlideover>
    </div>

    <ListingSearchTable
      :listings="listings"
      :loading="listingsQuery.isPending.value"
      :sort-by="listingSearch.sortBy"
      :sort-order="listingSearch.sortOrder"
      :page="listingSearch.page"
      :page-size="listingSearch.pageSize"
      :total="totalCount"
      @sort="setSort"
      @update:page="listingSearch.page = $event"
      @update:page-size="onPageSizeChange"
    />
  </div>
</template>
