import { storeToRefs } from 'pinia'

import { useBookingQueryUtils } from '~/common/lib/useBookingQueryUtils'
import { useListingBookingStore } from '~/modules/Listing/entities/booking/model/useListingBookingStore'
import useListing from '~/modules/Listing/entities/listing/model/useListing'

// Перенос Stay со страницы объекта в query чекаута.
// Дальше чекаут живёт отдельно и страничный стор не читает.
export default function useBookingCheckoutNavigation() {
  const router = useRouter()
  const { formatBookingQueryForUrl } = useBookingQueryUtils()
  const { mainListingData } = useListing()
  const listingBookingStore = useListingBookingStore()
  const { bookingInfo } = storeToRefs(listingBookingStore)

  function buildBaseBookingQuery() {
    return formatBookingQueryForUrl(
      bookingInfo.value.checkIn,
      bookingInfo.value.checkOut,
      bookingInfo.value.adults,
      bookingInfo.value.children,
      bookingInfo.value.childrenAges
    )
  }

  async function openListingCheckout(roomId?: number) {
    const listingId = mainListingData.value?.id
    if (!listingId) {
      return
    }

    await router.push({
      path: '/booking/listing',
      query: {
        listingId: String(listingId),
        ...(roomId
          ? {
              roomId: String(roomId)
            }
          : {}),
        ...buildBaseBookingQuery()
      }
    })
  }

  async function openHotelCheckout(
    roomId: number,
    offer?: { packetId: string, roomPlacingId: string }
  ) {
    const cid = mainListingData.value?.CID
    if (!cid) {
      return
    }

    await router.push({
      path: '/booking/hotel',
      query: {
        cid,
        roomId: String(roomId),
        ...(offer
          ? {
              packetId: offer.packetId,
              roomPlacingId: offer.roomPlacingId
            }
          : {}),
        ...buildBaseBookingQuery()
      }
    })
  }

  return {
    openHotelCheckout,
    openListingCheckout
  }
}
