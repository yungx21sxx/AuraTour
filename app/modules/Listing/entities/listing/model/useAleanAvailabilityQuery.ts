import type { ReservationAbodeTable, ReservationParams } from '#server/types/alean.soap';
import { format } from 'date-fns';
import type { MaybeRefOrGetter } from 'vue';
import { apiFetch } from '~/common/api/client';
import type { IQueryBooking } from '~/modules/Booking/types/query.types';
import { buildAleanAvailabilityState } from '~/modules/Listing/entities/listing/lib/buildAleanAvailability';
import useListing from '~/modules/Listing/entities/listing/model/useListing';

function buildAleanAvailabilityParams(
  bookingInfo: IQueryBooking,
  hotelCID?: string,
): ReservationParams | null {
  const { checkIn, checkOut, adults, childrenAges } = bookingInfo;

  if (!checkIn || !checkOut || !hotelCID) {
    return null;
  }

  return {
    hotelCIDs: [hotelCID],
    checkInDate: format(new Date(checkIn), 'yyyy-MM-dd'),
    checkOutDate: format(new Date(checkOut), 'yyyy-MM-dd'),
    adults,
    childrenAges,
  };
}

interface UseAleanAvailabilityQueryOptions {
  bookingInfo: MaybeRefOrGetter<IQueryBooking>;
  hotelCID: MaybeRefOrGetter<string | null | undefined>;
}

export default function useAleanAvailabilityQuery(options: UseAleanAvailabilityQueryOptions) {
  const isClient = import.meta.client;
  const isHydrated = ref(false);
  const bookingInfo = computed(() => toValue(options.bookingInfo));
  const hotelCID = computed(() => toValue(options.hotelCID));
  const { aleanListing, setAleanAvailabilityState, resetAleanAvailability } = useListing();
  const availabilityParams = computed(() =>
    buildAleanAvailabilityParams(bookingInfo.value, hotelCID.value ?? undefined),
  );
  const hasAvailabilityParams = computed(
    () =>
      isClient &&
      isHydrated.value &&
      Boolean(availabilityParams.value) &&
      !!aleanListing.value?.RoomCategoryList?.length,
  );

  onMounted(() => {
    isHydrated.value = true;
  });

  watch(
    availabilityParams,
    (params) => {
      if (!params) {
        resetAleanAvailability();
      }
    },
    { immediate: true },
  );

  const availabilityQuery = useQuery<ReservationAbodeTable>({
    key: () => {
      const params = availabilityParams.value;

      return [
        'listing',
        'alean-availability',
        hotelCID.value ?? 'NO_HOTEL',
        params?.checkInDate ?? 'NO_CHECK_IN',
        params?.checkOutDate ?? 'NO_CHECK_OUT',
        params?.adults ?? 0,
        params?.childrenAges?.join(',') ?? 'NO_CHILDREN',
      ] as const;
    },
    query: async () => {
      const params = availabilityParams.value;
      resetAleanAvailability();
      if (!params || !aleanListing.value?.RoomCategoryList?.length) {
        throw new Error('Alean availability query started without required params');
      }

      try {
        const availableRooms = await apiFetch<ReservationAbodeTable>('/api/alean/availability', {
          method: 'POST',
          body: params,
        });

        if (!availableRooms) {
          console.error('Alean availability returned empty response:', params);
          resetAleanAvailability();
          throw new Error('Alean availability returned empty response');
        }

        const nextAvailabilityState = buildAleanAvailabilityState(
          aleanListing.value,
          availableRooms,
          params,
        );

        setAleanAvailabilityState(nextAvailabilityState);
        return availableRooms;
      } catch (queryError) {
        console.error('Не удалось загрузить доступность Alean:', queryError);
        resetAleanAvailability();
        throw queryError;
      }
    },
    enabled: hasAvailabilityParams,
    staleTime: 1000 * 60 * 15,
  });

  const isAvailabilityLoading = computed(
    () =>
      hasAvailabilityParams.value &&
      (availabilityQuery.isLoading.value || availabilityQuery.isPending.value),
  );

  const hasAvailabilityResolved = computed(
    () =>
      hasAvailabilityParams.value &&
      !availabilityQuery.isPending.value &&
      !availabilityQuery.isLoading.value,
  );

  const hasAvailabilityError = computed(
    () => hasAvailabilityResolved.value && availabilityQuery.status.value === 'error',
  );

  async function refreshAvailability(force = true) {
    if (!isClient || !hasAvailabilityParams.value) {
      return;
    }

    await availabilityQuery.refetch(force);
  }

  return {
    isAvailabilityLoading,
    hasAvailabilityResolved,
    hasAvailabilityError,
    refreshAvailability,
  };
}
