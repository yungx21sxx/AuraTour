// Запрос живых тарифов Alean. В документ отеля результат не записывается:
// страница сама строит quote, когда есть успешный ответ.
// До гидрации запрос выключен, чтобы SSR и первый клиентский рендер совпали.

import type { ReservationAbodeTable, ReservationParams } from '#server/types/alean.soap';
import { formatLocalDate } from '#shared/booking/stayQuery';
import type { Stay } from '#shared/booking/stayQuery';
import { apiFetch } from '~/common/api/client';
import type { MaybeRefOrGetter } from 'vue';

function buildAleanAvailabilityParams(stay: Stay, hotelCID?: string): ReservationParams | null {
  if (!stay.checkIn || !stay.checkOut || !hotelCID) {
    return null;
  }

  return {
    hotelCIDs: [hotelCID],
    checkInDate: formatLocalDate(stay.checkIn),
    checkOutDate: formatLocalDate(stay.checkOut),
    adults: stay.adults,
    childrenAges: stay.childrenAges,
  };
}

interface UseAleanAvailabilityQueryOptions {
  stay: MaybeRefOrGetter<Stay>;
  hotelCID: MaybeRefOrGetter<string | null | undefined>;
  hasRooms: MaybeRefOrGetter<boolean>;
}

export default function useAleanAvailabilityQuery(options: UseAleanAvailabilityQueryOptions) {
  const isClient = import.meta.client;
  const isHydrated = ref(false);
  const stay = computed(() => toValue(options.stay));
  const hotelCID = computed(() => toValue(options.hotelCID));
  const hasRooms = computed(() => toValue(options.hasRooms));
  const availabilityParams = computed(() =>
    buildAleanAvailabilityParams(stay.value, hotelCID.value ?? undefined),
  );
  const hasAvailabilityParams = computed(
    () => isClient && isHydrated.value && Boolean(availabilityParams.value) && hasRooms.value,
  );

  onMounted(() => {
    isHydrated.value = true;
  });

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

      if (!params) {
        throw new Error('Alean availability query started without required params');
      }

      const availableRooms = await apiFetch<ReservationAbodeTable>('/api/alean/availability', {
        method: 'POST',
        body: params,
      });

      if (!availableRooms) {
        throw new Error('Alean availability returned empty response');
      }

      return availableRooms;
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

  const availabilityTable = computed(() => {
    if (!hasAvailabilityResolved.value || hasAvailabilityError.value) {
      return null;
    }

    return availabilityQuery.data.value ?? null;
  });

  return {
    availabilityTable,
    isAvailabilityLoading,
    hasAvailabilityResolved,
    hasAvailabilityError,
  };
}
