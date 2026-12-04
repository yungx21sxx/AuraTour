// Документ страницы объекта: ответ API как есть.
// Цена сюда не пишется — её считает quote от документа и Stay.
// Хранится только активный источник, MANUAL или ALEAN.

import type { AleanHotelDescription } from '#shared/types/response/alean.response'

import type { ManualListingDataResponse } from '#shared/types/response/listing.response'
import type { ListingSourceType } from '~/modules/Listing/entities/listing/model/listing.store.types'
import { defineStore } from 'pinia'

export type ListingDocument
  = | { source: 'MANUAL', listing: ManualListingDataResponse }
    | { source: 'ALEAN', listing: AleanHotelDescription }

export const useListingStore = defineStore('listing-store', () => {
  const document = ref<ListingDocument | null>(null)

  const listing = computed(() => {
    return document.value?.source === 'MANUAL'
      ? document.value.listing
      : null
  })

  const aleanListing = computed(() => {
    return document.value?.source === 'ALEAN'
      ? document.value.listing
      : null
  })

  const listingSourceType = computed<ListingSourceType>(() => {
    return document.value?.source ?? 'MANUAL'
  })

  const mainListingData = computed(() => {
    return document.value?.listing ?? null
  })

  // Замена документа целиком. Предыдущий источник не остаётся в сторе.
  function initListingData(
    listingResponse: ManualListingDataResponse | AleanHotelDescription,
    sourceType: ListingSourceType = 'MANUAL'
  ) {
    if (sourceType === 'ALEAN') {
      document.value = {
        source: 'ALEAN',
        listing: listingResponse as AleanHotelDescription
      }
      return
    }

    document.value = {
      source: 'MANUAL',
      listing: listingResponse as ManualListingDataResponse
    }
  }

  function clearListingData() {
    document.value = null
  }

  return {
    document,
    listing,
    aleanListing,
    listingSourceType,
    mainListingData,
    initListingData,
    clearListingData
  }
})
