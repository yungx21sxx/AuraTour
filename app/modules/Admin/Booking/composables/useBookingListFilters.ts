import type {
  BookingSortField,
  BookingSortOrder,
  BookingSourceType,
  BookingStatus
} from '#shared/types/response/booking.response'
import type {
  ListingLookupItem,
  ListingLookupResponse
} from '#shared/types/response/listing.response'
import type {
  BookingListFilters,
  ManagerFilterValue,
  ManagerOption
} from '~/modules/Admin/Booking/model/bookingList.types'
import { computed, onScopeDispose, ref, watch } from 'vue'
import { apiFetch } from '~/common/api/client'
import { useAuthUser } from '~/common/auth/useAuthUser'
import useSearch from '~/common/stores/useSearchInitData'
import { bookingFilterKey, checkInRange } from '~/modules/Admin/Booking/lib/bookingList'
import { sortOptions } from '~/modules/Admin/Booking/model/bookingList.constants'

const defaultSort = sortOptions[0] ?? {
  value: 'createdAt:desc',
  label: 'По дате создания',
  sortBy: 'createdAt' as const,
  sortOrder: 'desc' as const
}

export default function useBookingListFilters() {
  const authUser = useAuthUser()
  const search = useSearch()

  const selectedCityId = ref<number | null>(null)
  const selectedManagerId = ref<ManagerFilterValue | null>(null)
  const selectedStatuses = ref<BookingStatus[]>(['PENDING'])
  const sortBy = ref<BookingSortField>(defaultSort.sortBy)
  const sortOrder = ref<BookingSortOrder>(defaultSort.sortOrder)
  const selectedSort = computed({
    get: () => `${sortBy.value}:${sortOrder.value}`,
    set: (value: string) => {
      const option = sortOptions.find(item => item.value === value)
      if (!option)
        return
      sortBy.value = option.sortBy
      sortOrder.value = option.sortOrder
    }
  })
  const selectedSource = ref<BookingSourceType | null>(null)
  const selectedHousingTypeId = ref<number | null>(null)
  const checkInFrom = ref('')
  const checkInTo = ref('')
  const guestInput = ref<string | null>('')
  const appliedGuestQuery = ref('')
  const selectedListingId = ref<number | null>(null)
  const rememberedListing = ref<ListingLookupItem | null>(null)
  const listingSuggestions = ref<ListingLookupItem[]>([])
  const listingLookupLoading = ref(false)

  let guestTimer: ReturnType<typeof setTimeout> | undefined
  let listingTimer: ReturnType<typeof setTimeout> | undefined

  onScopeDispose(() => {
    if (guestTimer)
      clearTimeout(guestTimer)
    if (listingTimer)
      clearTimeout(listingTimer)
  })

  const cityOptions = computed(() =>
    search.cities.value.map(city => ({
      id: city.id,
      cityName: city.cityName
    }))
  )
  const housingTypeOptions = computed(() => search.listingTypes.value)

  const managersQuery = useQuery<ManagerOption[]>({
    key: () => ['admin', 'booking-filters', 'managers'],
    query: () => apiFetch<ManagerOption[]>('/api/users/load-managers'),
    staleTime: 1000 * 60 * 10
  })

  const managerOptions = computed<ManagerOption[]>(() => [
    { id: 'none', fullName: 'Не назначен' },
    ...(managersQuery.data.value ?? [])
  ])

  const defaultManagerId = computed(() =>
    authUser.value?.role === 'MANAGER'
      ? authUser.value.id
      : null
  )

  watch(
    () => authUser.value,
    (user) => {
      if (user?.role === 'MANAGER' && selectedManagerId.value === null) {
        selectedManagerId.value = user.id
      }
    },
    { immediate: true }
  )

  const bookingFilters = computed<BookingListFilters>(() => ({
    cityId: selectedCityId.value,
    managerId: selectedManagerId.value,
    statuses: selectedStatuses.value,
    sortBy: sortBy.value,
    sortOrder: sortOrder.value,
    guestQuery: appliedGuestQuery.value,
    listingId: selectedListingId.value,
    sourceType: selectedSource.value,
    housingTypeId: selectedHousingTypeId.value,
    checkInFrom: checkInFrom.value,
    checkInTo: checkInTo.value
  }))

  const filterKey = computed(() => bookingFilterKey(bookingFilters.value))

  watch(selectedListingId, (listingId) => {
    if (listingId === null) {
      rememberedListing.value = null
      return
    }

    const match = listingSuggestions.value.find(listing => listing.id === listingId)
    if (match)
      rememberedListing.value = match
  })

  const listingItems = computed(() => {
    const byId = new Map<number, ListingLookupItem>()
    if (rememberedListing.value)
      byId.set(rememberedListing.value.id, rememberedListing.value)
    for (const listing of listingSuggestions.value) byId.set(listing.id, listing)

    return [
      ...byId.values()
    ].map(listing => ({
      id: listing.id,
      label: listing.city
        ? `${listing.title}, ${listing.city}`
        : listing.title
    }))
  })

  function isDefaultStatuses(statuses: BookingStatus[]) {
    return statuses.length === 1 && statuses[0] === 'PENDING'
  }

  const activeFilterCount = computed(() => {
    let count = 0
    if (selectedCityId.value !== null)
      count += 1
    if (selectedManagerId.value !== defaultManagerId.value)
      count += 1
    if (!isDefaultStatuses(selectedStatuses.value))
      count += 1
    if (selectedSort.value !== defaultSort.value)
      count += 1
    if (selectedSource.value !== null)
      count += 1
    if (selectedHousingTypeId.value !== null)
      count += 1
    if (checkInFrom.value || checkInTo.value)
      count += 1
    return count
  })

  function resetFilters() {
    selectedCityId.value = null
    selectedManagerId.value = defaultManagerId.value
    selectedStatuses.value = ['PENDING']
    sortBy.value = defaultSort.sortBy
    sortOrder.value = defaultSort.sortOrder
    selectedSource.value = null
    selectedHousingTypeId.value = null
    checkInFrom.value = ''
    checkInTo.value = ''
  }

  function isCheckInRange(startOffset: number, endOffset: number) {
    const range = checkInRange(startOffset, endOffset)
    return checkInFrom.value === range.from && checkInTo.value === range.to
  }

  function setCheckInRange(startOffset: number, endOffset: number) {
    const range = checkInRange(startOffset, endOffset)
    checkInFrom.value = range.from
    checkInTo.value = range.to
  }

  function onGuestInput(value: string | null) {
    guestInput.value = value
    if (guestTimer)
      clearTimeout(guestTimer)
    guestTimer = setTimeout(() => {
      appliedGuestQuery.value = (guestInput.value ?? '').trim()
    }, 400)
  }

  function onListingSearch(value: string) {
    if (listingTimer)
      clearTimeout(listingTimer)
    listingTimer = setTimeout(async () => {
      const query = value.trim()
      if (query.length < 2) {
        listingSuggestions.value = []
        return
      }

      listingLookupLoading.value = true
      try {
        const result = await apiFetch<ListingLookupResponse>('/api/listings/lookup', {
          params: { q: query }
        })
        listingSuggestions.value = result.listings
      } catch {
        listingSuggestions.value = []
      } finally {
        listingLookupLoading.value = false
      }
    }, 300)
  }

  return {
    selectedCityId,
    selectedManagerId,
    selectedStatuses,
    selectedSort,
    sortBy,
    sortOrder,
    selectedSource,
    selectedHousingTypeId,
    checkInFrom,
    checkInTo,
    guestInput,
    selectedListingId,
    listingLookupLoading,
    cityOptions,
    housingTypeOptions,
    managerOptions,
    listingItems,
    filterKey,
    activeFilterCount,
    bookingFilters,
    resetFilters,
    isCheckInRange,
    setCheckInRange,
    onGuestInput,
    onListingSearch
  }
}
