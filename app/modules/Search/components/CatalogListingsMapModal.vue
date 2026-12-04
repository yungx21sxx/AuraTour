<script setup lang="ts">
import type { IListingItemResponse } from '#shared/types/response/listing.response'
import type { IFiltersInput } from '~/modules/Search/types/dto.types'
import type { IFiltersResponse } from '~/modules/Search/types/response.types'
import { numberToVariantsString } from '#shared/utils/wordForms'
import { ApiError } from '~/common/api/client'
import AppModal from '~/common/ui/base/AppModal.vue'
import ListingItemCatalog from '~/common/ui/listing/ListingItemCatalog.vue'
import CatalogListingsMap from '~/modules/Search/components/CatalogListingsMap.vue'
import FilterForm from '~/modules/Search/components/filters/FilterForm.vue'
import { fetchListingsFromPoint } from '~/modules/Search/services/CatalogApiService'
import { useSearchStore } from '~/modules/Search/stores/useSearchStore'

defineProps<{
  count: number
  filtering: boolean
  options: IFiltersResponse | null
}>()
const emit = defineEmits<{
  error: [error: ApiError]
}>()
const open = defineModel<boolean>({ required: true })
const filters = defineModel<IFiltersInput>('filters', { required: true })

const search = useSearchStore()
const device = useDevice()
const filtersOpen = ref(false)
const listingsOpen = ref(false)
const listingsLoading = ref(false)
const currentListings = ref<IListingItemResponse[]>([])

const sheetUi = {
  overlay: 'z-[100]',
  content: 'z-[100] max-w-[420px]'
}
const drawerUi = {
  overlay: 'z-[100]',
  content: 'z-[100] mt-0 h-[90dvh] max-h-[90dvh]'
}

watch(open, (isOpen) => {
  if (isOpen)
    return
  filtersOpen.value = false
  listingsOpen.value = false
})

async function openPoint(ids: number[]) {
  filtersOpen.value = false
  listingsOpen.value = true
  listingsLoading.value = true

  try {
    const listings = await fetchListingsFromPoint(ids, search.booking)
    currentListings.value = listings.sort((left, right) => {
      if (left.calculatedPrices && right.calculatedPrices)
        return left.calculatedPrices.totalPrice - right.calculatedPrices.totalPrice
      return left.minPrice - right.minPrice
    })
  } catch (error) {
    currentListings.value = []
    if (!(error instanceof ApiError))
      throw error
    emit('error', error)
  } finally {
    listingsLoading.value = false
  }
}

function openFilters() {
  listingsOpen.value = false
  filtersOpen.value = true
}
</script>

<template>
  <AppModal v-model:open="open" bare fullscreen mode="modal">
    <div
      class="h-[100svh] bg-neutral-50"
      :class="device.isMobile ? 'modal-mobile' : 'modal-desktop'"
    >
      <div v-if="!device.isMobile" class="map-filters relative">
        <div class="h-full overflow-y-auto px-6 pt-6 pb-24">
          <FilterForm v-model="filters" :options="options" />
        </div>
        <div class="pointer-events-none absolute inset-x-0 bottom-0 p-4">
          <UButton block class="pointer-events-auto shadow-lg" :loading="filtering">
            {{ count > 0 ? `Показать ${numberToVariantsString(count)}` : 'Жилье не найдено' }}
          </UButton>
        </div>
      </div>
      <div class="map-container">
        <div class="header">
          <UButton
            v-if="device.isMobile"
            color="primary"
            block
            @click="openFilters"
          >
            <template #leading>
              <UIcon name="i-lucide-sliders-horizontal" class="size-6" />
            </template>
            Фильтры жилья
          </UButton>
          <UButton color="tertiary" variant="solid" class="shadow-md" @click="open = false">
            <template #leading>
              <UIcon name="i-lucide-x" class="size-6" />
            </template>
            Закрыть
          </UButton>
        </div>
        <CatalogListingsMap
          target="modal"
          :active="open"
          @open-point="openPoint"
          @error="emit('error', $event)"
        />
      </div>
    </div>
  </AppModal>

  <UDrawer
    v-if="device.isMobile"
    v-model:open="filtersOpen"
    title="Фильтры"
    direction="bottom"
    :ui="drawerUi"
  >
    <template #body>
      <div class="pb-20">
        <FilterForm v-model="filters" :options="options" />
      </div>
      <UButton
        v-if="device.isMobile && filtersOpen"
     
        block
        class="fixed inset-x-4 bottom-4 w-auto shadow-lg"
        :loading="filtering"
        @click="filtersOpen = false"
      >
        {{ count > 0 ? `Показать ${numberToVariantsString(count)}` : 'Жилье не найдено' }}
      </UButton>
    </template>
  </UDrawer>
  <UDrawer
    v-if="device.isMobile"
    v-model:open="listingsOpen"
    title="Объекты на карте"
    direction="bottom"
    :ui="drawerUi"
  >
    <template #body>
      <div v-if="listingsLoading" class="flex justify-center py-10">
        <div
          class="h-10 w-10 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700"
          aria-hidden="true"
        />
      </div>
      <div v-else class="grid grid-cols-1 gap-4">
        <ListingItemCatalog
          v-for="listing of currentListings"
          :key="listing.id"
          open-blank
          catalog-kind="housing"
          :listing="listing"
        />
      </div>
    </template>
  </UDrawer>

  <USlideover v-else v-model:open="listingsOpen" title="Объекты на карте" side="right" :ui="sheetUi">
    <template #body>
      <div
        v-if="listingsLoading"
        class="flex justify-center py-10"
      >
        <div
          class="h-10 w-10 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700"
          aria-hidden="true"
        />
      </div>
      <div v-else class="grid grid-cols-1 gap-4">
        <ListingItemCatalog
          v-for="listing of currentListings"
          :key="listing.id"
          open-blank
          catalog-kind="housing"
          :listing="listing"
        />
      </div>
    </template>
  </USlideover>
</template>

<style scoped lang="scss">
  .modal-desktop {
    display: grid;
    grid-template-columns: 340px auto;
    max-height: 100svh;

    .map-filters {
      height: 100svh;
      overflow: hidden;
    }
  }

  .header {
    position: absolute;
    z-index: 1000;
    padding: 10px;
    display: flex;
    width: 100%;
    gap: 16px;

    .btn-filter {
      flex: 1;
    }
  }
</style>
