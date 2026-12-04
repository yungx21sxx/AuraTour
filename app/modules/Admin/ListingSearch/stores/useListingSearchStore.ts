import type { ListingSearchSortOrder } from '~/modules/Admin/ListingSearch/listingSearch.sort'
import { defineStore } from 'pinia'

export const useListingSearchStore = defineStore('admin-listing-search', () => {
  const page = ref(1)
  const pageSize = ref(20)
  const sortBy = ref('createdAt')
  const sortOrder = ref<ListingSearchSortOrder>('desc')
  const searchInput = ref('')
  const appliedQuery = ref('')
  const cityId = ref<number | null>(null)
  const sourceType = ref<'MANUAL' | 'ALEAN' | null>(null)
  const managerId = ref<number | 'none' | null>(null)
  const housingTypeId = ref<number | null>(null)
  const pricePeriods = ref<'with' | 'without' | null>(null)

  return {
    page,
    pageSize,
    sortBy,
    sortOrder,
    searchInput,
    appliedQuery,
    cityId,
    sourceType,
    managerId,
    housingTypeId,
    pricePeriods
  }
})
