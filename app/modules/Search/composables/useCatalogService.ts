import type { Ref } from 'vue'
import type { ICitySearchItem, IHotelSearchItem } from '#shared/types/response/search.response'
import type { BookingSearchMode } from '~/common/stores/useBookingData'
import type { TourCatalogSearch } from '~/modules/Search/stores/useSearchStore'
import type { IFiltersInput } from '~/modules/Search/types/dto.types'
import { ApiError } from '~/common/api/client'
import { useBookingQueryUtils } from '~/common/lib/useBookingQueryUtils'
import { useDebounce } from '~/common/lib/useDebounce'
import { useNotificationStore } from '~/common/notifications/useNotifications'
import { useBookingService } from '~/common/services/BookingService'
import { useBookingData } from '~/common/stores/useBookingData'
import useSearch from '~/common/stores/useSearchInitData'
import { useBookingSearchFields } from '~/common/ui/booking/useBookingSearchFields'
import { useSearchStore } from '~/modules/Search/stores/useSearchStore'
import { getSearchRedirectPath } from '~/modules/Search/utils/getSearchRedirectPath'
import { cleanObject } from '~/modules/Search/utils/parseFiltersQuery'

export function useCatalogService(
  isMapOpen: Ref<boolean>,
  onError: (error: ApiError) => void,
  findingTours: Ref<boolean>,
  tourModeAlert: Ref<string | null>
) {
  function report(error: unknown) {
    if (error instanceof ApiError) {
      onError(error)
      return
    }

    throw error
  }

  const route = useRoute()
  const router = useRouter()
  const { getCityBySlug } = useSearch()
  const search = useSearchStore()
  const booking = useBookingData()
  const bookingService = useBookingService()
  const notifications = useNotificationStore()
  const { tourSearchAlert } = useBookingSearchFields()
  const { parseBookingRouteQuery } = useBookingQueryUtils()

  function setSearchMode(isToursPage: boolean) {
    booking.setSearchMode(isToursPage ? 'tours' : 'housing')
  }

  function canRefreshCatalog() {
    return search.catalogKind !== 'tours' || search.tourSearch !== null
  }

  function pathParams(newCitySlug?: string | null) {
    return {
      citySlug: (route.params.citySlug as string) || null,
      typeSlug: (route.params.typeSlug as string) || null,
      seoKind: search.seoKind,
      newCitySlug
    }
  }

  const reloadWithFilters = useDebounce(() => {
    void syncFiltersToRoute()
  }, 500)

  const reloadSortedList = useDebounce(() => {
    void search.loadFirstPage().catch((error: unknown) => {
      report(error)
    })
  }, 400)

  const applyStayChange = useDebounce(async () => {
    if (booking.searchMode === 'tours')
      return
    // Страница, которую уже ушли, держит свой старый адрес и не должна возвращать на него.
    if (router.currentRoute.value.path !== route.path)
      return

    try {
      await navigateTo({
        path: getSearchRedirectPath(pathParams()),
        query: cleanObject({
          ...bookingService.getBookingQueryLinkParameters(),
          ...search.filtersDto
        })
      })

      const bookingParameters = parseBookingRouteQuery({ ...route.query })
      const citySlug = (route.params.citySlug as string) || null
      search.setBooking(bookingParameters, citySlug)
      await search.loadFirstPage()

      if (isMapOpen.value) {
        await refreshNuxtData('map-listings-list')
      }
    } catch (error) {
      report(error)
    }
  }, 300)

  function queueFilterReload() {
    if (!canRefreshCatalog())
      return
    search.filtering = true
    reloadWithFilters()
  }

  function queueListReload() {
    if (!canRefreshCatalog())
      return
    search.filtering = true
    reloadSortedList()
  }

  async function syncFiltersToRoute() {
    try {
      if (search.catalogKind === 'tours') {
        const tour = search.tourSearch
        if (!tour) {
          search.filtering = false
          return
        }

        await navigateTo({
          path: '/search/tours',
          query: cleanObject({
            checkIn: tour.checkIn,
            checkOut: tour.checkOut,
            adults: tour.adults,
            children: tour.children,
            childrenAges: tour.childrenAges,
            departCityCid: tour.departCityCid,
            ...(tour.citySlug
              ? { citySlug: tour.citySlug }
              : {}),
            ...search.filtersDto
          })
        })
      } else {
        await navigateTo({
          path: getSearchRedirectPath(pathParams()),
          query: cleanObject({
            ...bookingService.getBookingQueryLinkParameters(),
            ...search.filtersDto
          })
        })
      }

      await search.loadFirstPage()
    } catch (error) {
      search.filtering = false
      report(error)
    }
  }

  function setFilters(next: IFiltersInput) {
    search.chosenFilters = next
    queueFilterReload()
  }

  function setSort(value: unknown) {
    if (typeof value !== 'string')
      return
    search.sortBy = value as typeof search.sortBy
    queueListReload()
  }

  function setManager(value: unknown) {
    search.selectedManagerId = value == null || value === ''
      ? null
      : Number(value)
    queueListReload()
  }

  function resetFilters() {
    search.resetFilters()
    queueFilterReload()
  }

  function resetFiltersAndScroll() {
    if (import.meta.client) {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    resetFilters()
  }

  function selectListingType(id: number) {
    setFilters({
      ...search.chosenFilters,
      housingTypesId: [id]
    })
  }

  async function selectHotel(hotel: IHotelSearchItem) {
    await bookingService.goToHotel(hotel)
  }

  async function findTours(tour: TourCatalogSearch) {
    findingTours.value = true
    search.filtering = true
    try {
      await bookingService.goToCatalog()
      search.setTourSearch(tour)
      await search.loadFilterOptions(null)
      await search.loadFirstPage()
    } catch (error) {
      search.filtering = false
      report(error)
    } finally {
      findingTours.value = false
    }
  }

  async function changeSearchMode(mode: BookingSearchMode) {
    if (mode === booking.searchMode)
      return

    if (mode === 'tours') {
      const hasDates = Boolean(booking.bookingDates.from && booking.bookingDates.to)
      const message = tourSearchAlert(hasDates)

      booking.setSearchMode('tours')
      tourModeAlert.value = message || null

      if (message) {
        notifications.error(message)
        return
      }

      await bookingService.goToCatalog()
      return
    }

    tourModeAlert.value = null
    booking.setSearchMode('housing')

    const stayQuery = cleanObject({
      ...bookingService.getBookingQueryLinkParameters(),
      ...search.filtersDto
    })

    // «Найти туры» не нажимали: город прилёта остаётся черновиком и каталог жилья не меняет.
    if (route.path !== '/search/tours') {
      const citySlug = (route.params.citySlug as string) || null
      booking.setSelectedCity(citySlug
        ? getCityBySlug(citySlug)
        : null)

      await navigateTo({
        path: route.path,
        query: stayQuery
      })

      const bookingParameters = parseBookingRouteQuery({ ...route.query })
      search.setBooking(bookingParameters, citySlug)
      await search.loadFirstPage()
      return
    }

    const nextCitySlug = booking.tourAllAbkhazia
      ? null
      : booking.selectedCity?.slug || null

    await navigateTo({
      path: nextCitySlug
        ? `/search/city/${nextCitySlug}`
        : '/search',
      query: stayQuery
    })
  }

  async function selectCity(city: ICitySearchItem) {
    const previous = booking.selectedCity?.slug ?? null
    booking.setSelectedCity(city)
    await followCity(city.slug, previous)
  }

  async function followCity(next: string | null, previous: string | null) {
    if (booking.searchMode === 'tours')
      return
    if (!next || next === previous)
      return

    await navigateTo(
      {
        path: getSearchRedirectPath(pathParams(next)),
        query: cleanObject({
          ...bookingService.getBookingQueryLinkParameters(),
          ...search.filtersDto
        })
      },
      { external: true }
    )
  }

  function applyStay() {
    void applyStayChange()
  }

  return {
    setSearchMode,
    setFilters,
    setSort,
    setManager,
    resetFilters,
    resetFiltersAndScroll,
    selectCity,
    selectListingType,
    selectHotel,
    findTours,
    changeSearchMode,
    applyStay
  }
}
