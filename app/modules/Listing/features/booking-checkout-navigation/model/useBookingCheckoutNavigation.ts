import { storeToRefs } from 'pinia';

import { useBookingQueryUtils } from '~/modules/Booking';
import useListing from '~/modules/Listing/entities/listing/model/useListing';
import { useListingBookingStore } from '~/modules/Listing/entities/booking/model/useListingBookingStore';

export default function useBookingCheckoutNavigation() {
  const router = useRouter();
  const { formatBookingQueryForUrl } = useBookingQueryUtils();
  const { mainListingData, listingSourceType } = useListing();
  const listingBookingStore = useListingBookingStore();
  const { bookingInfo } = storeToRefs(listingBookingStore);

  function buildBaseBookingQuery() {
    return formatBookingQueryForUrl(
      bookingInfo.value.checkIn,
      bookingInfo.value.checkOut,
      bookingInfo.value.adults,
      bookingInfo.value.children,
      bookingInfo.value.childrenAges,
    );
  }

  async function openListingCheckout(roomId?: number) {
    const listingId = mainListingData.value?.id;
    if (!listingId) {
      return;
    }

    await router.push({
      path: '/booking/listing',
      query: {
        listingId: String(listingId),
        ...(roomId ? { roomId: String(roomId) } : {}),
        ...buildBaseBookingQuery(),
      },
    });
  }

  async function openHotelCheckout(roomId: number) {
    const cid = mainListingData.value?.CID;
    if (!cid) {
      return;
    }

    await router.push({
      path: '/booking/hotel',
      query: {
        cid,
        roomId: String(roomId),
        ...buildBaseBookingQuery(),
      },
    });
  }

  async function openCheckout(roomId?: number) {
    if (listingSourceType.value === 'ALEAN') {
      if (!roomId) {
        return;
      }

      await openHotelCheckout(roomId);
      return;
    }

    await openListingCheckout(roomId);
  }

  return {
    openCheckout,
    openHotelCheckout,
    openListingCheckout,
  };
}
