// Живой пакет тура с перелётом. В документ отеля не записывается.
// До гидрации запрос выключен, чтобы SSR и первый клиентский рендер совпали.

import type { AleanTourAvailabilityResponse } from '#shared/types/dto/alean-tour-availability.dto';
import { formatLocalDate, type Stay } from '#shared/booking/stayQuery';
import { apiFetch } from '~/common/api/client';
import type { MaybeRefOrGetter } from 'vue';

interface TourAvailabilityParams {
  hotelCID: string;
  departCityCid: string;
  checkInDate: string;
  checkOutDate: string;
  adults: number;
  childrenAges: number[];
}

function buildTourAvailabilityParams(
  stay: Stay,
  hotelCID?: string,
  departCityCid?: string | null,
): TourAvailabilityParams | null {
  if (!stay.checkIn || !stay.checkOut || !hotelCID || !departCityCid) {
    return null;
  }

  return {
    hotelCID,
    departCityCid,
    checkInDate: formatLocalDate(stay.checkIn),
    checkOutDate: formatLocalDate(stay.checkOut),
    adults: stay.adults,
    childrenAges: stay.childrenAges,
  };
}

interface UseAleanTourAvailabilityQueryOptions {
  stay: MaybeRefOrGetter<Stay>;
  hotelCID: MaybeRefOrGetter<string | null | undefined>;
  departCityCid: MaybeRefOrGetter<string | null>;
  hasRooms: MaybeRefOrGetter<boolean>;
  enabled?: MaybeRefOrGetter<boolean>;
}

export default function useAleanTourAvailabilityQuery(
  options: UseAleanTourAvailabilityQueryOptions,
) {
  const isClient = import.meta.client;
  const isHydrated = ref(false);
  const stay = computed(() => toValue(options.stay));
  const hotelCID = computed(() => toValue(options.hotelCID));
  const departCityCid = computed(() => toValue(options.departCityCid));
  const hasRooms = computed(() => toValue(options.hasRooms));
  const requestEnabled = computed(() => toValue(options.enabled) ?? true);
  const tourParams = computed(() =>
    buildTourAvailabilityParams(stay.value, hotelCID.value ?? undefined, departCityCid.value),
  );
  const hasTourParams = computed(
    () =>
      requestEnabled.value &&
      isClient &&
      isHydrated.value &&
      Boolean(tourParams.value) &&
      hasRooms.value,
  );

  onMounted(() => {
    isHydrated.value = true;
  });

  const tourQuery = useQuery<AleanTourAvailabilityResponse>({
    key: () => {
      const params = tourParams.value;

      return [
        'listing',
        'alean-tour-availability',
        hotelCID.value ?? 'NO_HOTEL',
        params?.departCityCid ?? 'NO_DEPART_CITY',
        params?.checkInDate ?? 'NO_CHECK_IN',
        params?.checkOutDate ?? 'NO_CHECK_OUT',
        params?.adults ?? 0,
        params?.childrenAges?.join(',') ?? 'NO_CHILDREN',
      ] as const;
    },
    query: async () => {
      const params = tourParams.value;

      if (!params) {
        throw new Error('Alean tour query started without required params');
      }

      const tour = await apiFetch<AleanTourAvailabilityResponse>('/api/alean/tour-availability', {
        method: 'POST',
        body: params,
      });

      if (!tour) {
        throw new Error('Alean tour availability returned empty response');
      }

      return tour;
    },
    enabled: hasTourParams,
    staleTime: 1000 * 60 * 15,
  });

  const isTourLoading = computed(
    () => hasTourParams.value && (tourQuery.isLoading.value || tourQuery.isPending.value),
  );

  const hasTourResolved = computed(
    () => hasTourParams.value && !tourQuery.isPending.value && !tourQuery.isLoading.value,
  );

  const hasTourError = computed(() => hasTourResolved.value && tourQuery.status.value === 'error');

  const tourCard = computed(() => {
    if (hasTourError.value) {
      return null;
    }

    // Как у stay: пока новый запрос в полёте, держим прошлый успешный ответ — номера не мигают.
    if (tourQuery.data.value) {
      return tourQuery.data.value;
    }

    if (!hasTourResolved.value) {
      return null;
    }

    return null;
  });

  return {
    tourCard,
    isTourLoading,
    hasTourResolved,
    hasTourError,
  };
}
