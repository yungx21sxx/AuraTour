import { useBookingQueryUtils } from '~/modules/Booking';
import useListing from '~/modules/Listing/composables/useListing';
import useListingBooking from '~/modules/Listing/composables/useListingBooking';

export default function useBookingCheckoutNavigation() {
  const router = useRouter();
  const { formatBookingQueryForUrl } = useBookingQueryUtils();
  const { mainListingData, listingSourceType } = useListing();
  const { dateModal, peopleCount } = useListingBooking();

  function buildBaseBookingQuery() {
    return formatBookingQueryForUrl(
      dateModal.value.checkIn,
      dateModal.value.checkOut,
      peopleCount.value.adults,
      peopleCount.value.children,
      peopleCount.value.childrenAges,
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
