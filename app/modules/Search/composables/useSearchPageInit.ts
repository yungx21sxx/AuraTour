import type { TourCatalogSearch } from '~/modules/Search/stores/useSearchStore'
import { formatLocalDate } from '#shared/booking/stayQuery'
import { useBookingQueryUtils } from '~/common/lib/useBookingQueryUtils'
import { useBookingService } from '~/common/services/BookingService'
import { useBookingData } from '~/common/stores/useBookingData'
import useSearch from '~/common/stores/useSearchInitData'
import { useSearchStore } from '~/modules/Search/stores/useSearchStore'
import { parseFiltersQuery } from '~/modules/Search/utils/parseFiltersQuery'

function readQueryString(value: unknown): string | null {
  if (typeof value === 'string' && value)
    return value
  if (Array.isArray(value) && typeof value[0] === 'string' && value[0])
    return value[0]
  return null
}

export default function useSearchPageInit() {
  const route = useRoute()
  const search = useSearchStore()
  const bookingData = useBookingData()
  const bookingService = useBookingService()
  const { getCityBySlug, getDepartCityByCid, getListingTypeBySlug, loadSearchData } = useSearch()
  const { parseBookingRouteQuery } = useBookingQueryUtils()

  const isInitialized = ref(false)

  const isToursPage = computed(() => route.path === '/search/tours')
  const citySlug = computed(() => (route.params.citySlug as string) || null)
  const typeSlug = computed(() => (route.params.typeSlug as string) || null)

  function setChosenCityBySlug(slug: string | null) {
    if (!slug)
      return
    bookingData.setSelectedCity(getCityBySlug(slug))
  }

  function buildTourSearch(
    departCityCid: string | null,
    arrivalSlug: string | null,
    checkIn: Date | null,
    checkOut: Date | null
  ): TourCatalogSearch | null {
    if (!departCityCid || !checkIn || !checkOut)
      return null

    return {
      citySlug: arrivalSlug,
      cityId: arrivalSlug
        ? (bookingData.selectedCity?.id ?? null)
        : null,
      departCityCid,
      checkIn: formatLocalDate(checkIn),
      checkOut: formatLocalDate(checkOut),
      adults: bookingData.peopleCount.adults,
      children: bookingData.peopleCount.children,
      childrenAges: bookingData.peopleCount.childrenAges
    }
  }

  // Города, типы жилья и параметры из адреса. Сеть каталога не трогает.
  async function initializeSearchPage() {
    isInitialized.value = false
    await loadSearchData()

    const query = { ...route.query }
    const bookingParameters = parseBookingRouteQuery(query)
    const filters = parseFiltersQuery(query)

    if (isToursPage.value) {
      const departCityCid = readQueryString(query.departCityCid)
      const arrivalSlug = readQueryString(query.citySlug)
      bookingData.setSelectedDepartCity(getDepartCityByCid(departCityCid))

      if (arrivalSlug) {
        bookingData.setSelectedCity(getCityBySlug(arrivalSlug))
      } else {
        bookingData.setTourAllAbkhazia()
      }

      bookingService.setBookingFromQuery(query)
      search.init({
        catalogKind: 'tours',
        bookingQuery: bookingParameters,
        citySlug: arrivalSlug,
        filters,
        tourSearch: buildTourSearch(
          bookingData.selectedDepartCity?.cid ?? null,
          arrivalSlug,
          bookingParameters.checkIn,
          bookingParameters.checkOut
        )
      })
      isInitialized.value = true
      return
    }

    if (typeSlug.value) {
      const selectedListingType = getListingTypeBySlug(typeSlug.value)
      if (selectedListingType) {
        bookingData.setSelectedListingType(selectedListingType)
        filters.housingTypesId = [selectedListingType.id]
      }
    }

    setChosenCityBySlug(citySlug.value)
    bookingService.setBookingFromQuery(query)
    search.init({
      catalogKind: 'housing',
      bookingQuery: bookingParameters,
      citySlug: citySlug.value,
      filters,
      tourSearch: null
    })

    isInitialized.value = true
  }

  // Опции фильтров и первая страница выдачи. Без маршрута тура запрос не уходит.
  async function loadInitialData() {
    if (search.isCatalogLoaded())
      return

    if (search.catalogKind === 'tours') {
      if (!search.tourSearch)
        return

      await search.loadFilterOptions(search.tourSearch.cityId)
      await search.loadFirstPage()
      return
    }

    if (!search.bookingQuery) {
      throw new Error('Параметры не инициализированы')
    }

    await search.loadFilterOptions(bookingData.selectedCity ? bookingData.selectedCity.id : null)
    await search.loadFirstPage()
  }

  return {
    isInitialized,
    citySlug,
    typeSlug,
    initializeSearchPage,
    loadInitialData
  }
}
