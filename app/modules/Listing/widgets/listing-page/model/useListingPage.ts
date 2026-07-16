import type { AleanHotelDescription } from '#shared/types/response/alean.response';
import type { ManualListingDataResponse } from '#shared/types/response/listing.response';
import { storeToRefs } from 'pinia';
import type { LocationQuery, LocationQueryValue } from 'vue-router';
import { apiFetch } from '~/common/api/client';
import { useAuthUser } from '~/common/auth/useAuthUser';
import useStatistics from '~/common/lib/useStatistics';
import { useBookingQueryUtils } from '~/modules/Booking';
import type { IQueryBooking } from '~/modules/Booking/types/query.types';
import { useListingBookingStore } from '~/modules/Listing/entities/booking/model/useListingBookingStore';
import useGallery from '~/modules/Listing/entities/listing/model/useGallery';
import useListing from '~/modules/Listing/entities/listing/model/useListing';

export interface UseListingPageOptions {
  listingId?: number;
  listingCID?: string;
  listingType?: 'REGULAR' | 'ALEAN';
}

type ListingPageErrorInfo = {
  statusCode?: number;
  status?: number;
  message?: string;
};

function normalizeError(value: unknown) {
  if (!value || typeof value !== 'object') {
    return null;
  }

  return value as ListingPageErrorInfo;
}

const BOOKING_QUERY_KEYS = ['checkIn', 'checkOut', 'adults', 'children', 'childrenAges'] as const;

function normalizeQueryValue(value: LocationQueryValue | LocationQueryValue[] | undefined) {
  if (Array.isArray(value)) {
    return value.map((item) => item?.toString() ?? '');
  }

  if (value == null) {
    return undefined;
  }

  return value.toString();
}

function areQueryValuesEqual(
  left: LocationQueryValue | LocationQueryValue[] | undefined,
  right: string | string[] | undefined,
) {
  const normalizedLeft = normalizeQueryValue(left);

  if (Array.isArray(normalizedLeft) || Array.isArray(right)) {
    if (!Array.isArray(normalizedLeft) || !Array.isArray(right)) {
      return false;
    }

    return (
      normalizedLeft.length === right.length &&
      normalizedLeft.every((value, index) => value === right[index])
    );
  }

  return normalizedLeft === right;
}

function removeBookingQueryParams(
  query: LocationQuery,
): Record<string, LocationQueryValue | LocationQueryValue[]> {
  const nextQuery = { ...query };

  for (const key of BOOKING_QUERY_KEYS) {
    delete nextQuery[key];
  }

  return nextQuery;
}

export default function useListingPage(options: UseListingPageOptions) {
  const { listingId, listingCID, listingType = 'REGULAR' } = options;
  const route = useRoute();
  const router = useRouter();
  const { galleyThumbsModalIsOpen } = useGallery();
  const { isMobileOrTablet } = useDevice();

  const {
    initListingData,
    aleanListing,
    mainListingData,
    updateListingPrices,
    clearListingData,
    listing,
    queryForGoBack,
  } = useListing();

  const { parseBookingRouteQuery, formatBookingQueryForUrl } = useBookingQueryUtils();
  const listingBookingStore = useListingBookingStore();
  const { booking, bookingInfo } = storeToRefs(listingBookingStore);
  const authUser = useAuthUser();
  const { incrementStatistic } = useStatistics();

  const isLoading = ref(false);
  const error = ref<Error | null>(null);
  const mapLoaded = ref(false);
  const isPageInitialized = ref(false);

  const access = computed(() => {
    const fullAccess = Boolean(
      authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role),
    );
    const isManual = listingType === 'REGULAR';

    const isListingOwner = isManual
      ? Boolean(
          authUser.value && listing.value?.owner && authUser.value.id === listing.value.owner.id,
        )
      : Boolean(
          authUser.value &&
          mainListingData.value?.owner &&
          authUser.value.id === mainListingData.value.owner.id,
        );

    return {
      fullAccess,
      isListingOwner,
    };
  });

  const shouldLoadAdminPanel = computed(() => {
    return access.value.fullAccess || access.value.isListingOwner;
  });

  async function incrementViewStatistic() {
    if (access.value.fullAccess || access.value.isListingOwner) {
      return;
    }

    const targetId = listingType === 'ALEAN' ? aleanListing.value?.id : listing.value?.id;
    if (!targetId) {
      return;
    }

    try {
      await incrementStatistic('views', targetId);
    } catch (statisticsError) {
      console.error('Не удалось обновить статистику просмотра:', statisticsError);
    }
  }

  async function fetchListingData() {
    try {
      if (listingType === 'ALEAN' && listingCID) {
        const hotel = await apiFetch<AleanHotelDescription>(`/api/alean/hotel/${listingCID}`);
        if (!hotel) {
          throw new Error('Отель не найден');
        }

        return hotel;
      }

      if (listingType === 'REGULAR' && listingId) {
        const manualListing = await apiFetch<ManualListingDataResponse>(
          `/api/listing/${listingId}`,
        );
        if (!manualListing) {
          throw new Error('Объект не найден');
        }

        return manualListing;
      }

      throw new Error('Неверные параметры для загрузки данных');
    } catch (fetchError) {
      const parsedError = normalizeError(fetchError);

      if (parsedError?.statusCode === 404 || parsedError?.status === 404) {
        throw new Error('Объект не найден');
      }

      if (parsedError?.message) {
        throw new Error(parsedError.message);
      }

      throw new Error('Ошибка при загрузке данных объекта');
    }
  }

  function syncManualListingStateByBooking(currentBookingInfo: IQueryBooking) {
    if (!isPageInitialized.value) {
      return;
    }

    if (listingType === 'ALEAN') {
      return;
    }

    const { checkIn, checkOut, adults, children, childrenAges } = currentBookingInfo;
    if (!checkIn || !checkOut || !listing.value?.id) {
      return;
    }

    updateListingPrices(checkIn, checkOut, {
      adults,
      children,
      childrenAges,
    });
  }

  watch(bookingInfo, syncManualListingStateByBooking);

  watch(
    bookingInfo,
    async (currentBookingInfo) => {
      if (!import.meta.client || !isPageInitialized.value) {
        return;
      }

      const nextBookingQuery = formatBookingQueryForUrl(
        currentBookingInfo.checkIn,
        currentBookingInfo.checkOut,
        currentBookingInfo.adults,
        currentBookingInfo.children,
        currentBookingInfo.childrenAges,
      ) as Record<string, string | string[] | number>;

      const hasBookingQueryChanges = BOOKING_QUERY_KEYS.some((key) => {
        const nextValue = key in nextBookingQuery ? nextBookingQuery[key] : undefined;
        const normalizedNextValue = Array.isArray(nextValue)
          ? nextValue.map((value) => String(value))
          : nextValue == null
            ? undefined
            : String(nextValue);

        return !areQueryValuesEqual(route.query[key], normalizedNextValue);
      });

      if (!hasBookingQueryChanges) {
        return;
      }

      await router.replace({
        query: {
          ...removeBookingQueryParams(route.query),
          ...nextBookingQuery,
        },
      });
    },
    { deep: true },
  );

  async function initializePage() {
    const routeQuery = { ...route.query };
    isPageInitialized.value = false;

    if (listingType === 'REGULAR') {
      queryForGoBack.value = routeQuery;
    }

    const bookingQuery: IQueryBooking = parseBookingRouteQuery(routeQuery);

    isLoading.value = true;
    error.value = null;

    try {
      const data = await fetchListingData();

      if (listingType === 'ALEAN') {
        initListingData(data as AleanHotelDescription, bookingQuery, 'ALEAN');
      } else {
        initListingData(data as ManualListingDataResponse, bookingQuery, 'MANUAL');
      }

      listingBookingStore.setBookingInfo(bookingQuery);
      mapLoaded.value = true;
      isPageInitialized.value = true;

      await incrementViewStatistic();
      syncManualListingStateByBooking(bookingInfo.value);
    } catch (caughtError) {
      error.value =
        caughtError instanceof Error ? caughtError : new Error('Ошибка загрузки страницы');
      throw error.value;
    } finally {
      isLoading.value = false;
    }
  }

  async function handlePageInit() {
    try {
      await initializePage();
    } catch (err: unknown) {
      console.error('Ошибка при инициализации страницы:', err);
      throw err;
    }
  }

  function cleanup() {
    isPageInitialized.value = false;
    clearListingData();
  }

  onBeforeUnmount(() => {
    cleanup();
  });

  return {
    isLoading,
    error,
    mapLoaded,
    access,
    shouldLoadAdminPanel,
    handlePageInit,
    initializePage,
    cleanup,
    listing,
    aleanListing,
    mainListingData,
    booking,
    bookingInfo,
    galleyThumbsModalIsOpen,
    isMobileOrTablet,
  };
}
