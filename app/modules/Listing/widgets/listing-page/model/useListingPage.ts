// Сборка страницы объекта: загрузка документа, Stay из query, quote для виджетов.
// provide вызывается до await, иначе дочерние виджеты не увидят контекст.
// 404 пробрасывается кодом ответа, без сравнения текста ошибки.

import type { LocationQuery, LocationQueryValue } from 'vue-router'
import type { AleanHotelDescription } from '#shared/types/response/alean.response'
import type { ManualListingDataResponse } from '#shared/types/response/listing.response'
import type { ListingPageQuote } from '~/modules/Listing/features/listing-session'
import { formatLocalDate, formatStayQuery, parseStayQuery } from '#shared/booking/stayQuery'
import { PriceUtils } from '#shared/utils/price.utils'
import { ApiError, apiFetch } from '~/common/api/client'
import { useAuthUser } from '~/common/auth/useAuthUser'
import useStatistics from '~/common/lib/useStatistics'
import { useListingBookingStore } from '~/modules/Listing/entities/booking/model/useListingBookingStore'
import { quoteAleanStay } from '~/modules/Listing/entities/listing/lib/quoteAleanStay'
import { quoteAleanTour } from '~/modules/Listing/entities/listing/lib/quoteAleanTour'
import { quoteManualStay } from '~/modules/Listing/entities/listing/lib/quoteManualStay'
import useAleanAvailabilityQuery from '~/modules/Listing/entities/listing/model/useAleanAvailabilityQuery'
import useAleanTourAvailabilityQuery from '~/modules/Listing/entities/listing/model/useAleanTourAvailabilityQuery'
import useListing from '~/modules/Listing/entities/listing/model/useListing'
import { provideListingGallery } from '~/modules/Listing/features/listing-gallery'
import {

  provideListingPageContext
} from '~/modules/Listing/features/listing-session'

export interface UseListingPageOptions {
  listingId?: number
  listingCID?: string
  listingType?: 'REGULAR' | 'ALEAN'
}

const BOOKING_QUERY_KEYS = [
  'checkIn',
  'checkOut',
  'adults',
  'children',
  'childrenAges'
] as const

function readStatusCode(value: unknown) {
  if (value instanceof ApiError) {
    return value.statusCode
  }

  if (
    value
    && typeof value === 'object'
    && 'statusCode' in value
    && typeof value.statusCode === 'number'
  ) {
    return value.statusCode || 500
  }

  return 500
}

function normalizeQueryValue(value: LocationQueryValue | LocationQueryValue[] | undefined) {
  if (Array.isArray(value)) {
    return value.map(item => item?.toString() ?? '')
  }

  if (value == null) {
    return undefined
  }

  return value.toString()
}

function areQueryValuesEqual(
  left: LocationQueryValue | LocationQueryValue[] | undefined,
  right: string | string[] | number | number[] | undefined
) {
  const normalizedLeft = normalizeQueryValue(left)
  const normalizedRight = Array.isArray(right)
    ? right.map(item => String(item))
    : right == null
      ? undefined
      : String(right)

  if (Array.isArray(normalizedLeft) || Array.isArray(normalizedRight)) {
    if (!Array.isArray(normalizedLeft) || !Array.isArray(normalizedRight)) {
      return false
    }

    return (
      normalizedLeft.length === normalizedRight.length
      && normalizedLeft.every((value, index) => value === normalizedRight[index])
    )
  }

  return normalizedLeft === normalizedRight
}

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

function removeBookingQueryParams(query: LocationQuery) {
  const nextQuery = { ...query }

  for (const key of BOOKING_QUERY_KEYS) {
    delete nextQuery[key]
  }

  return nextQuery
}

export default async function useListingPage(options: UseListingPageOptions) {
  const { listingId, listingCID, listingType = 'REGULAR' } = options
  const sourceType = listingType === 'ALEAN'
    ? 'ALEAN'
    : 'MANUAL'
  const route = useRoute()
  const router = useRouter()
  const gallery = provideListingGallery()
  const { isMobileOrTablet } = useDevice()
  const { initListingData, document, aleanListing, listing } = useListing()
  const listingBookingStore = useListingBookingStore()
  const { bookingInfo } = storeToRefs(listingBookingStore)
  const authUser = useAuthUser()
  const { incrementStatistic } = useStatistics()
  const priceUtils = new PriceUtils()
  const datePickerOpen = ref(false)
  const routeSyncReady = ref(false)

  function openDatePicker() {
    datePickerOpen.value = true
  }

  const listingRequest = useAsyncData(
    sourceType === 'ALEAN'
      ? `hotel:${listingCID}`
      : `listing:${listingId}`,
    async () => {
      if (sourceType === 'ALEAN' && listingCID) {
        const hotel = await apiFetch<AleanHotelDescription>(`/api/alean/hotel/${listingCID}`)
        if (!hotel) {
          throw createError({ statusCode: 404, statusMessage: 'Отель не найден' })
        }

        return hotel
      }

      if (sourceType === 'MANUAL' && listingId) {
        const manualListing = await apiFetch<ManualListingDataResponse>(
          `/api/listing/${listingId}`
        )
        if (!manualListing) {
          throw createError({ statusCode: 404, statusMessage: 'Объект не найден' })
        }

        return manualListing
      }

      throw createError({
        statusCode: 400,
        statusMessage: 'Неверные параметры для загрузки данных'
      })
    }
  )

  const departCityCid = computed(() =>
    sourceType === 'ALEAN'
      ? readQueryString(route.query.departCityCid)
      : null
  )
  const isTourMode = computed(() => Boolean(departCityCid.value))
  const hotelCID = computed(() => aleanListing.value?.CID)
  const hasRooms = computed(() => (aleanListing.value?.RoomCategoryList.length ?? 0) > 0)
  // Stay-запрос не глушим в режиме тура: варианты проживания остаются в кэше
  // и снова показываются при возврате или если тур не нашёлся.
  const availability = useAleanAvailabilityQuery({
    stay: bookingInfo,
    hotelCID,
    hasRooms
  })
  const tourAvailability = useAleanTourAvailabilityQuery({
    stay: bookingInfo,
    hotelCID,
    departCityCid,
    hasRooms,
    enabled: isTourMode
  })

  const stayQuote = computed(() => {
    const currentDocument = document.value
    if (!currentDocument || currentDocument.source !== 'ALEAN') {
      return null
    }

    return quoteAleanStay(
      currentDocument.listing,
      availability.availabilityTable.value,
      bookingInfo.value.checkIn
        ? formatLocalDate(bookingInfo.value.checkIn)
        : null,
      bookingInfo.value.checkOut
        ? formatLocalDate(bookingInfo.value.checkOut)
        : null
    )
  })

  // Производная цена. Документ остаётся ответом API.
  const quote = computed<ListingPageQuote | null>(() => {
    const currentDocument = document.value
    if (!currentDocument) {
      return null
    }

    if (currentDocument.source === 'MANUAL') {
      return {
        source: 'MANUAL',
        ...quoteManualStay(currentDocument.listing, bookingInfo.value, priceUtils)
      }
    }

    if (isTourMode.value) {
      const tourQuote = quoteAleanTour(
        currentDocument.listing,
        tourAvailability.tourCard.value
      )
      const tourPending
        = tourAvailability.isTourLoading.value || !tourAvailability.hasTourResolved.value

      // Пока тур грузится или пакеты есть — показываем тур. Если туров нет — обычные номера.
      if (tourPending || tourQuote.hasOffers || !stayQuote.value) {
        return {
          source: 'ALEAN',
          ...tourQuote
        }
      }

      return {
        source: 'ALEAN',
        ...stayQuote.value
      }
    }

    if (!stayQuote.value) {
      return null
    }

    return {
      source: 'ALEAN',
      ...stayQuote.value
    }
  })

  const access = computed(() => {
    const fullAccess = Boolean(
      authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role)
    )
    const ownerId = document.value?.listing.owner?.id

    return {
      fullAccess,
      isListingOwner: Boolean(authUser.value && ownerId && authUser.value.id === ownerId)
    }
  })

  const shouldLoadAdminPanel = computed(() => {
    return access.value.fullAccess || access.value.isListingOwner
  })

  const isLoading = computed(() => listingRequest.status.value === 'pending')
  const mapLoaded = computed(() => document.value !== null)

  provideListingPageContext({
    document,
    stay: bookingInfo,
    quote,
    access,
    openDatePicker,
    datePickerOpen,
    availability: {
      isLoading: computed(() =>
        isTourMode.value
          ? tourAvailability.isTourLoading.value
          : availability.isAvailabilityLoading.value
      ),
      hasResolved: computed(() =>
        isTourMode.value
          ? tourAvailability.hasTourResolved.value
          : availability.hasAvailabilityResolved.value
      ),
      hasError: computed(() =>
        isTourMode.value
          ? tourAvailability.hasTourError.value
          : availability.hasAvailabilityError.value
      ),
      mode: computed(() => (isTourMode.value ? 'tour' : 'stay')),
      stayHasOffers: computed(() => Boolean(stayQuote.value?.hasOffers))
    }
  })

  // Stay — источник правды. Query обновляется следом и только на клиенте,
  // чтобы первый разбор адреса не заменял сам себя.
  watch(
    bookingInfo,
    async (currentStay) => {
      if (!import.meta.client || !routeSyncReady.value) {
        return
      }

      const nextBookingQuery = formatStayQuery(currentStay)
      const hasBookingQueryChanges = BOOKING_QUERY_KEYS.some((key) => {
        const nextValue = key in nextBookingQuery
          ? nextBookingQuery[key]
          : undefined
        return !areQueryValuesEqual(route.query[key], nextValue)
      })

      if (!hasBookingQueryChanges) {
        return
      }

      await router.replace({
        query: {
          ...removeBookingQueryParams(route.query),
          ...nextBookingQuery
        }
      })
    },
    { deep: true }
  )

  function applyLoaded(value: AleanHotelDescription | ManualListingDataResponse) {
    initListingData(value, sourceType)
    listingBookingStore.setStay(parseStayQuery(route.query))
    routeSyncReady.value = true
  }

  function failListing(reason: unknown): never {
    const statusCode = readStatusCode(reason)
    throw createError({
      statusCode,
      statusMessage:
        statusCode === 404
          ? sourceType === 'ALEAN'
            ? 'Отель не найден'
            : 'Объект не найден'
          : 'Ошибка сервера'
    })
  }

  if (import.meta.server) {
    const { data, error } = await listingRequest
    const loaded = data.value
    if (error.value || !loaded)
      failListing(error.value)
    applyLoaded(loaded)
  } else if (listingRequest.data.value) {
    applyLoaded(listingRequest.data.value)
  } else {
    watch(listingRequest.data, (value) => {
      if (value)
        applyLoaded(value)
    })
    watch(listingRequest.error, (value) => {
      if (value)
        failListing(value)
    })
  }

  if (import.meta.client) {
    const viewCounted = ref(false)
    watch(() => document.value?.listing.id, (targetId) => {
      if (!targetId || viewCounted.value || access.value.fullAccess || access.value.isListingOwner)
        return

      viewCounted.value = true
      void incrementStatistic('views', targetId).catch((statisticsError) => {
        console.error('Не удалось обновить статистику просмотра:', statisticsError)
      })
    })
  }

  return {
    isLoading,
    mapLoaded,
    access,
    shouldLoadAdminPanel,
    document,
    listing,
    aleanListing,
    quote,
    galleyThumbsModalIsOpen: gallery.galleyThumbsModalIsOpen,
    isMobileOrTablet
  }
}
