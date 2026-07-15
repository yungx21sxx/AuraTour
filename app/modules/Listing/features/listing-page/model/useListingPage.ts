import type { AleanHotelDescription } from '#shared/types/response/alean.response';
import type { ManualListingDataResponse } from '#shared/types/response/listing.response';
import { format } from 'date-fns';
import { storeToRefs } from 'pinia';
import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
import { useBookingQueryUtils } from '~/modules/Booking';
import type { IQueryBooking } from '~/modules/Booking/types/query.types';
import useStatistics from '~/modules/Common/useStatistics';
import { useListingBookingStore } from '~/modules/Listing/entities/booking/model/useListingBookingStore';
import useListing from '~/modules/Listing/entities/listing/model/useListing';

export interface UseListingPageOptions {
  listingId?: number;
  listingCID?: string;
  listingType?: 'REGULAR' | 'ALEAN';
}

function normalizeError(value: unknown) {
  if (!value || typeof value !== 'object') {
    return null;
  }

  return value as {
    statusCode?: number;
    status?: number;
    message?: string;
  };
}

export default function useListingPage(options: UseListingPageOptions) {
  const { listingId, listingCID, listingType = 'REGULAR' } = options;

  const {
    initListingData,
    aleanListing,
    mainListingData,
    updateListingPrices,
    getAleanAvailability,
    clearListingData,
    listing,
    queryForGoBack,
  } = useListing();

  const { parseBookingRouteQuery } = useBookingQueryUtils();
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
        const hotel = await $fetch<AleanHotelDescription>(`/api/alean/hotel/${listingCID}`);
        if (!hotel) {
          throw new Error('Отель не найден');
        }

        return hotel;
      }

      if (listingType === 'REGULAR' && listingId) {
        const manualListing = await $fetch<ManualListingDataResponse>(`/api/listing/${listingId}`);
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

  async function syncListingStateByBooking(currentBookingInfo: IQueryBooking) {
    if (!isPageInitialized.value) {
      return;
    }

    if (listingType === 'ALEAN') {
      const { checkIn, checkOut, adults, childrenAges } = currentBookingInfo;
      if (!checkIn || !checkOut || !aleanListing.value?.CID) {
        return;
      }

      await getAleanAvailability({
        hotelCIDs: [aleanListing.value.CID],
        checkInDate: format(new Date(checkIn), 'yyyy-MM-dd'),
        checkOutDate: format(new Date(checkOut), 'yyyy-MM-dd'),
        adults,
        childrenAges,
      });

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

  watch(bookingInfo, syncListingStateByBooking);

  async function initializePage() {
    const route = useRoute();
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
      await syncListingStateByBooking(bookingInfo.value);
    } catch (caughtError) {
      error.value =
        caughtError instanceof Error ? caughtError : new Error('Ошибка загрузки страницы');
      throw error.value;
    } finally {
      isLoading.value = false;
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
    initializePage,
    cleanup,
    listing,
    aleanListing,
    mainListingData,
    booking,
    bookingInfo,
  };
}
