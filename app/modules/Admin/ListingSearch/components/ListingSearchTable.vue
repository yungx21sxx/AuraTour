<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import type {
  AdminListingPriceCoverage,
  AdminListingTableItem
} from '#shared/types/response/listing.response'
import type { ListingSearchSortOrder } from '../listingSearch.sort'
import { h } from 'vue'
import { listingSearchSortFields } from '../listingSearch.sort'

const props = defineProps<{
  listings: AdminListingTableItem[]
  loading: boolean
  sortBy: string
  sortOrder: ListingSearchSortOrder
  page: number
  pageSize: number
  total: number
}>()

const emit = defineEmits<{
  'sort': [sortBy: string, sortOrder: ListingSearchSortOrder]
  'update:page': [page: number]
  'update:pageSize': [pageSize: number]
}>()

const pageSizeItems = [
  { label: '20', value: 20 },
  { label: '50', value: 50 }
]
const sourceLabels: Record<string, string> = {
  MANUAL: 'Наш объект',
  ALEAN: 'Алеан'
}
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
  'декабря'
]
const priceFormatter = new Intl.NumberFormat('ru-RU')
const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
})

function sortMark(sorted: false | 'asc' | 'desc') {
  if (sorted === 'asc')
    return '↑'
  if (sorted === 'desc')
    return '↓'
  return '↕'
}

function sortHeader(label: string) {
  return ({ column }: {
    column: {
      getIsSorted: () => false | 'asc' | 'desc'
      toggleSorting: (desc?: boolean) => void
    }
  }) => h('button', {
    type: 'button',
    class: 'inline-flex items-center gap-1 font-semibold',
    onClick: () => column.toggleSorting(column.getIsSorted() === 'asc')
  }, [
    label,
    h('span', { 'class': 'text-slate-400', 'aria-hidden': 'true' }, sortMark(column.getIsSorted()))
  ])
}

function sortableColumn(id: (typeof listingSearchSortFields)[number]['id']): TableColumn<AdminListingTableItem> {
  const field = listingSearchSortFields.find(item => item.id === id)
  return {
    id,
    accessorKey: id === 'bookings'
      ? 'bookingsCount'
      : id,
    header: sortHeader(field?.label ?? id),
    enableSorting: true
  }
}

const columns: TableColumn<AdminListingTableItem>[] = [
  { id: 'photo', header: 'Фото', enableSorting: false },
  sortableColumn('title'),
  sortableColumn('city'),
  sortableColumn('createdAt'),
  sortableColumn('address'),
  sortableColumn('sourceType'),
  sortableColumn('housingType'),
  sortableColumn('minPrice'),
  { id: 'priceCoverage', header: 'Периоды цен', enableSorting: false },
  sortableColumn('manager'),
  sortableColumn('owner'),
  sortableColumn('catalogPosition'),
  sortableColumn('cityPosition'),
  sortableColumn('bookings')
]

const sorting = computed({
  get: () => [
    { id: props.sortBy, desc: props.sortOrder === 'desc' }
  ],
  set: (value: { id: string, desc: boolean }[]) => {
    const next = value[0]
    if (!next)
      return
    const order: ListingSearchSortOrder = next.desc
      ? 'desc'
      : 'asc'
    if (next.id === props.sortBy && order === props.sortOrder)
      return
    emit('sort', next.id, order)
  }
})

const pageRangeLabel = computed(() => {
  if (!props.total)
    return '0–0 из 0'
  const from = (props.page - 1) * props.pageSize + 1
  const to = Math.min(props.page * props.pageSize, props.total)
  return `${from}–${to} из ${props.total}`
})

function listingPagePath(item: AdminListingTableItem) {
  return `/admin/listing/${item.id}`
}

function formatPrice(value: number | null) {
  if (value == null)
    return 'Не указана'
  return `${priceFormatter.format(value)} ₽`
}

function formatCreatedAt(value: string) {
  return dateFormatter.format(new Date(value))
}

function formatCoverage(coverage: AdminListingPriceCoverage) {
  if (coverage.kind === 'season') {
    const start = `${coverage.startDay} ${seasonMonths[coverage.startMonth - 1] ?? ''}`
    const end = `${coverage.endDay} ${seasonMonths[coverage.endMonth - 1] ?? ''}`
    return `${start} — ${end}`
  }
  return `${formatCreatedAt(coverage.start)} — ${formatCreatedAt(coverage.end)}`
}

function onPageSizeChange(value: number | string) {
  emit('update:pageSize', Number(value) === 50
    ? 50
    : 20)
}
</script>

<template>
  <div class="min-w-0 max-w-full">
    <div class="overflow-x-auto">
      <UTable
        v-model:sorting="sorting"
        :data="listings"
        :columns="columns"
        :loading="loading && !listings.length"
        :sorting-options="{ manualSorting: true, enableSortingRemoval: false }"
        empty="Объекты не найдены"
        :ui="{
          root: 'overflow-visible',
          base: 'w-max min-w-full',
          tbody: 'divide-y divide-slate-100',
          separator: 'hidden',
          th: '!px-2 !py-2 text-left text-sm font-semibold',
          td: '!px-2 !py-1.5 align-middle text-sm whitespace-normal'
        }"
      >
        <template #photo-cell="{ row }">
          <img
            v-if="row.original.photoUrl"
            :src="row.original.photoUrl"
            :alt="row.original.title"
            class="size-10 rounded object-cover"
          >
          <div
            v-else
            class="flex size-10 items-center justify-center rounded bg-slate-100 text-slate-400"
            aria-hidden="true"
          >
            <UIcon name="i-lucide-image" class="size-5" />
          </div>
        </template>

        <template #title-cell="{ row }">
          <NuxtLink class="block w-56 font-semibold whitespace-normal text-slate-900" :to="listingPagePath(row.original)">
            {{ row.original.title }}
          </NuxtLink>
        </template>

        <template #bookings-cell="{ row }">
          {{ row.original.bookingsCount }}
        </template>

        <template #address-cell="{ row }">
          <span class="block w-48 whitespace-normal">{{ row.original.address }}</span>
        </template>

        <template #createdAt-cell="{ row }">
          {{ formatCreatedAt(row.original.createdAt) }}
        </template>

        <template #sourceType-cell="{ row }">
          <UBadge
            :color="row.original.sourceType === 'ALEAN' ? 'secondary' : 'primary'"
            variant="soft"
            size="sm"
            class="rounded"
          >
            {{ sourceLabels[row.original.sourceType] }}
          </UBadge>
        </template>

        <template #minPrice-cell="{ row }">
          <span class="font-medium text-slate-900">{{ formatPrice(row.original.minPrice) }}</span>
        </template>

        <template #priceCoverage-cell="{ row }">
          <span v-if="row.original.priceCoverage" class="whitespace-nowrap">
            {{ formatCoverage(row.original.priceCoverage) }}
          </span>
          <span v-else class="text-slate-400">Периодов нет</span>
        </template>

        <template #manager-cell="{ row }">
          <NuxtLink
            v-if="row.original.manager"
            class="font-medium text-primary-700"
            :to="`/admin/user/${row.original.manager.id}`"
          >
            {{ row.original.manager.name }}
          </NuxtLink>
          <span v-else class="text-slate-400">Не назначен</span>
        </template>

        <template #owner-cell="{ row }">
          <NuxtLink
            v-if="row.original.owner"
            class="font-medium text-primary-700"
            :to="`/admin/user/${row.original.owner.id}`"
          >
            {{ row.original.owner.name }}
          </NuxtLink>
          <span v-else class="text-slate-400">Не указан</span>
        </template>

        <template #catalogPosition-cell="{ row }">
          {{ row.original.catalogPosition ?? '—' }}
        </template>

        <template #cityPosition-cell="{ row }">
          {{ row.original.cityPosition ?? '—' }}
        </template>
      </UTable>
    </div>

    <div class="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="text-sm text-slate-600">
        {{ pageRangeLabel }}
      </p>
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
        <UPagination
          :page="page"
          :items-per-page="pageSize"
          :total="total"
          @update:page="emit('update:page', $event)"
        />
      </div>
    </div>
  </div>
</template>
