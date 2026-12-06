import type { CatalogListItem } from '#shared/types/response/listing.response'
import type { IQueryBooking } from '~/common/types/query-booking'
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types'
import type {
  FiltersDTO,
  GetAvailableListingsDTO,
  IFiltersInput
} from '~/modules/Search/types/dto.types'
import type { IFiltersResponse, ISeoPage } from '~/modules/Search/types/response.types'
import type { SeoKind } from '~/modules/Search/utils/getSearchRedirectPath'
import { parseLocalDate } from '#shared/booking/stayQuery'
import { getFoundListingsLabel } from '#shared/utils/wordForms'
import {
  fetchAvailableListings,
  fetchAvailableTours,
  fetchMapListings as requestMapListings,
  fetchSeoPage as requestSeoPage,
  fetchTourMapListings as requestTourMapListings
} from '~/modules/Search/services/CatalogApiService'
import { fetchFilters, fetchTourFilters } from '~/modules/Search/services/FiltersApiService'
import {
  defaultFiltersInput,
  filtersInputToDto,
  filtersQueryToInput
} from '~/modules/Search/utils/parseFiltersQuery'

const defaultBooking: BookingInfoDTO = {
  citySlug: null,
  checkIn: null,
  checkOut: null,
  peoples: 2
}

function toBookingDto(query: IQueryBooking, citySlug: string | null): BookingInfoDTO {
  const childrenWithExtraPlaces = query.childrenAges
    ? query.childrenAges.reduce((acc, val) => (val > 7
        ? acc + 1
        : 0), 0)
    : 0

  return {
    citySlug,
    checkIn: query.checkIn,
    checkOut: query.checkOut,
    peoples: query.adults + childrenWithExtraPlaces
  }
}

export type CatalogKind = 'housing' | 'tours'

export interface TourCatalogSearch {
  citySlug: string | null
  cityId: number | null
  departCityCid: string
  checkIn: string
  checkOut: string
  adults: number
  children: number
  childrenAges: number[]
}

export const useSearchStore = defineStore('search-page', () => {
  const bookingQuery = ref<IQueryBooking | null>(null)
  const booking = ref<BookingInfoDTO>({ ...defaultBooking })
  const catalogKind = ref<CatalogKind>('housing')
  const tourSearch = ref<TourCatalogSearch | null>(null)
  const chosenFilters = ref<IFiltersInput>(defaultFiltersInput())
  const sortBy = ref<GetAvailableListingsDTO['sortBy']>('popularity')
  const selectedManagerId = ref<number | null>(null)

  const listings = ref<CatalogListItem[]>([])
  const listingsCount = ref(0)
  const page = ref(1)
  const hasMore = ref(true)
  const listLoading = ref(false)
  const filtering = ref(false)

  const filterOptions = ref<IFiltersResponse | null>(null)
  const loadedCatalogKey = ref<string | null>(null)

  const seoPage = ref<ISeoPage | null>(null)
  const seoKind = ref<SeoKind>('none')

  const filtersDto = computed(() => filtersInputToDto(chosenFilters.value))

  const isAnyFilterSelected = computed(() => {
    const filters = chosenFilters.value
    const hasArrayFilter
      = filters.amenitiesId.length > 0
        || filters.foodsId.length > 0
        || filters.housingTypesId.length > 0
        || filters.infrastructureId.length > 0
        || filters.listingTypes.length > 0

    const options = filterOptions.value
    const hasPriceFilter
      = !!filters.priceRange
        && !!options
        && (filters.priceRange[0] !== options.priceFrom || filters.priceRange[1] !== options.priceTo)

    const hasRoomFilter = filters.minRoomCount !== null && filters.minRoomCount !== 1

    return hasArrayFilter || hasPriceFilter || hasRoomFilter
  })

  const listingsCountText = computed(() => {
    if (listLoading.value || filtering.value) {
      return catalogKind.value === 'tours'
        ? 'Загрузка туров...'
        : 'Загрузка вариантов жилья...'
    }

    if (catalogKind.value === 'tours' && !tourSearch.value) {
      return 'Выберите маршрут и даты'
    }

    return getFoundListingsLabel(listingsCount.value, catalogKind.value)
  })

  const noToursFound = computed(
    () =>
      catalogKind.value === 'tours'
      && tourSearch.value !== null
      && listingsCount.value === 0
      && !filtering.value
      && !listLoading.value
  )

  const canLoadMore = computed(() => !listLoading.value && hasMore.value)

  async function fetchCatalogPage() {
    if (catalogKind.value === 'tours') {
      const tour = tourSearch.value
      if (!tour) {
        throw new Error('Параметры тура не заданы')
      }

      return fetchAvailableTours({
        booking: {
          citySlug: tour.citySlug,
          checkIn: tour.checkIn,
          checkOut: tour.checkOut,
          departCityCid: tour.departCityCid,
          adults: tour.adults,
          childrenAges: tour.childrenAges
        },
        filters: filtersDto.value,
        sortBy: sortBy.value,
        managerId: selectedManagerId.value,
        page: page.value
      })
    }

    const params: GetAvailableListingsDTO & { page: number } = {
      booking: booking.value,
      filters: filtersDto.value,
      sortBy: sortBy.value,
      managerId: selectedManagerId.value,
      page: page.value
    }

    return fetchAvailableListings(params)
  }

  function catalogKey() {
    const query = bookingQuery.value
    return JSON.stringify({
      kind: catalogKind.value,
      city: booking.value.citySlug,
      checkIn: query?.checkIn?.getTime() ?? null,
      checkOut: query?.checkOut?.getTime() ?? null,
      adults: query?.adults ?? null,
      children: query?.children ?? null,
      childrenAges: query?.childrenAges ?? [],
      filters: chosenFilters.value,
      sort: sortBy.value,
      managerId: selectedManagerId.value,
      tour: tourSearch.value
    })
  }

  function markCatalogLoaded() {
    loadedCatalogKey.value = catalogKey()
  }

  function isCatalogLoaded() {
    return loadedCatalogKey.value !== null && loadedCatalogKey.value === catalogKey()
  }

  function clearListings() {
    listings.value = []
    listingsCount.value = 0
    page.value = 1
    hasMore.value = true
  }

  async function loadFirstPage() {
    if (catalogKind.value === 'tours' && !tourSearch.value) {
      clearListings()
      hasMore.value = false
      filtering.value = false
      return
    }

    listings.value = []
    page.value = 1
    hasMore.value = true
    filtering.value = true

    try {
      const { count, listings: nextListings } = await fetchCatalogPage()
      listings.value = nextListings
      listingsCount.value = count
      page.value = 2
      hasMore.value = nextListings.length > 0 && nextListings.length < count
      markCatalogLoaded()
    } catch (error) {
      throw error
    } finally {
      filtering.value = false
    }
  }

  async function loadMore() {
    if (!canLoadMore.value)
      return

    listLoading.value = true

    try {
      const { count, listings: nextListings } = await fetchCatalogPage()

      if (nextListings.length === 0) {
        hasMore.value = false
        return
      }

      listings.value.push(...nextListings)
      listingsCount.value = count
      page.value += 1

      if (listings.value.length >= count) {
        hasMore.value = false
      }
    } catch (error) {
      throw error
    } finally {
      listLoading.value = false
      filtering.value = false
    }
  }

  function init(input: {
    catalogKind?: CatalogKind
    bookingQuery: IQueryBooking
    citySlug: string | null
    filters: FiltersDTO
    tourSearch?: TourCatalogSearch | null
  }) {
    const nextKind = input.catalogKind ?? 'housing'
    const kindChanged = catalogKind.value !== nextKind
    catalogKind.value = nextKind
    tourSearch.value = input.tourSearch ?? null
    bookingQuery.value = input.bookingQuery
    booking.value = toBookingDto(input.bookingQuery, input.citySlug)
    chosenFilters.value = filtersQueryToInput(input.filters)

    if ((kindChanged || nextKind === 'tours') && !isCatalogLoaded()) {
      clearListings()
      hasMore.value = Boolean(input.tourSearch)
      if (nextKind === 'tours') {
        filterOptions.value = null
        seoPage.value = null
        seoKind.value = 'none'
      }
    }
  }

  function setBooking(query: IQueryBooking, citySlug: string | null) {
    bookingQuery.value = query
    booking.value = toBookingDto(query, citySlug)
  }

  function setTourSearch(next: TourCatalogSearch) {
    catalogKind.value = 'tours'
    tourSearch.value = next
    setBooking(
      {
        adults: next.adults,
        children: next.children,
        childrenAges: next.childrenAges,
        checkIn: parseLocalDate(next.checkIn),
        checkOut: parseLocalDate(next.checkOut)
      },
      next.citySlug
    )
  }

  async function loadFilterOptions(cityId: number | null) {
    if (catalogKind.value === 'tours') {
      const tour = tourSearch.value
      if (!tour)
        return

      const data = await fetchTourFilters({
        cityId: tour.cityId,
        checkIn: tour.checkIn,
        checkOut: tour.checkOut,
        departCityCid: tour.departCityCid,
        adults: tour.adults,
        childrenAges: tour.childrenAges
      })

      if (data) {
        filterOptions.value = data
      }
      return
    }

    const query = bookingQuery.value
    if (!query) {
      throw new Error('Параметры не инициализированы')
    }

    const data = await fetchFilters({
      cityId,
      checkIn: query.checkIn,
      checkOut: query.checkOut,
      peoples: query.adults
    })

    if (data) {
      filterOptions.value = data
    }
  }

  function resetFilters() {
    chosenFilters.value = defaultFiltersInput()
  }

  async function loadSeoPage(citySlug: string | null, typeSlug: string | null) {
    if (typeSlug && !citySlug)
      seoKind.value = 'type'
    else if (typeSlug && citySlug)
      seoKind.value = 'city-type'
    else seoKind.value = 'none'

    if (!citySlug && !typeSlug) {
      seoPage.value = null
      return null
    }

    const pageData = await requestSeoPage(citySlug, typeSlug)
    seoPage.value = pageData
    return pageData
  }

  function fetchMapListings() {
    const tour = tourSearch.value

    if (catalogKind.value === 'tours') {
      if (!tour) {
        return Promise.resolve({ count: 0, points: [] })
      }

      return requestTourMapListings({
        booking: {
          citySlug: tour.citySlug,
          checkIn: tour.checkIn,
          checkOut: tour.checkOut,
          departCityCid: tour.departCityCid,
          adults: tour.adults,
          childrenAges: tour.childrenAges
        },
        filters: filtersDto.value,
        sortBy: sortBy.value,
        managerId: selectedManagerId.value
      })
    }

    return requestMapListings(booking.value, filtersDto.value)
  }

  return {
    bookingQuery,
    booking,
    catalogKind,
    tourSearch,
    chosenFilters,
    sortBy,
    selectedManagerId,
    listings,
    listingsCount,
    page,
    hasMore,
    listLoading,
    filtering,
    filterOptions,
    seoPage,
    seoKind,
    filtersDto,
    isAnyFilterSelected,
    listingsCountText,
    noToursFound,
    canLoadMore,
    isCatalogLoaded,
    init,
    setBooking,
    setTourSearch,
    loadFilterOptions,
    loadFirstPage,
    loadMore,
    resetFilters,
    loadSeoPage,
    fetchMapListings
  }
})
