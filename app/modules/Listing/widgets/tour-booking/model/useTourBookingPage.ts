// Страница бронирования тура: query → search params → Pinia-стор перелётов.

import type { LocationQueryValue } from 'vue-router'
import { formatLocalDate, formatStayQuery, parseStayQuery } from '#shared/booking/stayQuery'
import { useTourFlightsStore } from '~/modules/Listing/features/tour-booking'

function readQueryString(value: LocationQueryValue | LocationQueryValue[] | undefined) {
  const raw = Array.isArray(value)
    ? value[0]
    : value

  if (raw == null) {
    return null
  }

  const text = raw.toString().trim()

  return text || null
}

export function useTourBookingPage() {
  const route = useRoute()
  const flightsStore = useTourFlightsStore()
  const cid = computed(() => readQueryString(route.query.cid))
  const roomKey = computed(() => readQueryString(route.query.roomKey))
  const departCityCid = computed(() => readQueryString(route.query.departCityCid))
  const tourCid = computed(() => readQueryString(route.query.tourCid))
  const stay = computed(() => parseStayQuery(route.query))
  const paramsReady = computed(() =>
    Boolean(
      cid.value
      && roomKey.value
      && departCityCid.value
      && stay.value.checkIn
      && stay.value.checkOut
    )
  )

  const searchKey = computed(() =>
    [
      cid.value ?? 'none',
      roomKey.value ?? 'none',
      departCityCid.value ?? 'none',
      tourCid.value ?? 'none',
      stay.value.checkIn
        ? formatLocalDate(stay.value.checkIn)
        : 'none',
      stay.value.checkOut
        ? formatLocalDate(stay.value.checkOut)
        : 'none',
      stay.value.adults,
      stay.value.childrenAges.join(',')
    ].join(':')
  )

  watch(
    searchKey,
    () => {
      if (!paramsReady.value || !cid.value || !roomKey.value || !departCityCid.value) {
        void flightsStore.setSearchParams(null)
        return
      }

      const checkIn = stay.value.checkIn
      const checkOut = stay.value.checkOut

      if (!checkIn || !checkOut) {
        void flightsStore.setSearchParams(null)
        return
      }

      void flightsStore.setSearchParams({
        hotelCID: cid.value,
        roomCategoryCid: roomKey.value,
        departCityCid: departCityCid.value,
        checkInDate: formatLocalDate(checkIn),
        checkOutDate: formatLocalDate(checkOut),
        adults: stay.value.adults,
        childrenAges: stay.value.childrenAges,
        ...(tourCid.value
          ? { tourCid: tourCid.value }
          : {})
      })
    },
    { immediate: true }
  )

  const isLoading = computed(() => paramsReady.value && flightsStore.loading)
  const hasError = computed(() => {
    if (isLoading.value) {
      return false
    }

    if (!paramsReady.value) {
      return true
    }

    return flightsStore.error
  })

  const backTo = computed(() => {
    const stayQuery = formatStayQuery(stay.value)
    const query: Record<string, string | string[]> = {}

    for (const [key, value] of Object.entries(stayQuery)) {
      query[key] = Array.isArray(value)
        ? value.map(String)
        : String(value)
    }

    if (departCityCid.value) {
      query.departCityCid = departCityCid.value
    }

    if (tourCid.value) {
      query.tourCid = tourCid.value
    }

    return {
      path: cid.value
        ? `/hotel/${cid.value}`
        : '/hotels',
      query
    }
  })

  return {
    cid,
    roomKey,
    departCityCid,
    stay,
    paramsReady,
    flightsStore,
    hotelName: computed(() => flightsStore.hotelName),
    roomName: computed(() => flightsStore.roomName),
    departCityName: computed(() => flightsStore.departCityName),
    tourName: computed(() => flightsStore.tourName),
    isLoading,
    hasError,
    backTo
  }
}
