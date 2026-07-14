import type { AleanHotelDescription } from '#shared/types/response/alean.response';
import type { ManualListingDataResponse } from '#shared/types/response/listing.response';
import { format } from 'date-fns';
import { storeToRefs } from 'pinia';
import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
import { useBookingQueryUtils } from '~/modules/Booking';
import type { IQueryBooking } from '~/modules/Booking/types/query.types';
import useStatistics from '~/modules/Common/useStatistics';
import useListing from '~/modules/Listing/composables/useListing';
import { useListingBookingStore } from '~/modules/Listing/stores/useListingBookingStore';

export interface UseListingPageOptions {
  target: 'page' | 'modal';
  listingId?: number;
  listingCID?: string;
  listingType?: 'REGULAR' | 'ALEAN';
}

export default function useListingPage(options: UseListingPageOptions) {
  const { target, listingId, listingCID, listingType = 'REGULAR' } = options;

  // Composables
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

  // State
  const isLoading = ref(false);
  const error = ref<Error | null>(null);
  const mapLoaded = ref(false);
  const stopWatchers: (() => void)[] = [];

  const normalizeError = (value: unknown) => {
    if (!value || typeof value !== 'object') {
      return null;
    }

    return value as {
      statusCode?: number;
      status?: number;
      message?: string;
    };
  };

  const access = computed(() => {
    const fullAccess = !!(authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role));
    let isListingOwner = false;

    if (listingType === 'ALEAN' && mainListingData.value?.owner) {
      isListingOwner = !!(authUser.value && authUser.value.id === mainListingData.value.owner.id);
    } else if (listingType === 'REGULAR' && listing.value?.owner) {
      isListingOwner = !!(authUser.value && authUser.value.id === listing.value.owner.id);
    }

    return { fullAccess, isListingOwner };
  });

  const shouldLoadAdminPanel = computed(
    () => !!(access.value.isListingOwner || access.value.fullAccess),
  );

  const incrementViewStatistic = async () => {
    if (access.value.isListingOwner || access.value.fullAccess) return;

    try {
      const id = listingType === 'ALEAN' ? aleanListing.value?.id : listing.value?.id;

      if (id) {
        await incrementStatistic('views', id);
      }
    } catch (e) {
      console.log('Failed to increment statistic:', e);
    }
  };

  const fetchListingData = async () => {
    try {
      if (listingType === 'ALEAN' && listingCID) {
        const hotel = await $fetch<AleanHotelDescription>(`/api/alean/hotel/${listingCID}`);
        if (!hotel) {
          throw new Error('Отель не найден');
        }
        return hotel;
      } else if (listingType === 'REGULAR' && listingId) {
        const listingData = await $fetch(`/api/listing/${listingId}`);
        if (!listingData) {
          throw new Error('Объект не найден');
        }
        return listingData;
      }

      throw new Error('Неверные параметры для загрузки данных');
    } catch (fetchError: unknown) {
      const normalizedError = normalizeError(fetchError);

      // Обрабатываем ошибки от API
      if (normalizedError?.statusCode === 404 || normalizedError?.status === 404) {
        throw new Error('Объект не найден');
      }

      // Если это другая ошибка сети или сервера
      if (normalizedError?.message) {
        throw new Error(normalizedError.message);
      }

      // Fallback для неизвестных ошибок
      throw new Error('Ошибка при загрузке данных объекта');
    }
  };

  const setupWatchers = () => {
    if (listingType === 'ALEAN') {
      // Alean-specific watcher
      const aleanWatcher = watch(
        bookingInfo,
        async ({ checkIn, checkOut, adults, childrenAges }) => {
          if (!checkIn || !checkOut) return;

          await getAleanAvailability({
            hotelCIDs: [aleanListing.value.CID],
            checkInDate: format(new Date(checkIn), 'yyyy-MM-dd'),
            checkOutDate: format(new Date(checkOut), 'yyyy-MM-dd'),
            adults,
            childrenAges,
          });

          if (target === 'page') {
            const router = useRouter();
            await router.replace({
              path: `/hotel/${aleanListing.value.CID}`,
              query: {
                checkIn: typeof checkIn === 'string' ? checkIn : format(checkIn, 'yyyy-MM-dd'),
                checkOut: typeof checkOut === 'string' ? checkOut : format(checkOut, 'yyyy-MM-dd'),
                adults: adults.toString(),
                childrenAges: childrenAges.map((age: number) => age?.toString() || ''),
              },
            });
          }
        },
      );

      stopWatchers.push(() => aleanWatcher());
    } else {
      // Regular listing watcher
      const regularWatcher = watch(
        bookingInfo,
        async ({ checkIn, checkOut, adults, children, childrenAges }) => {
          if (checkIn && checkOut) {
            updateListingPrices(checkIn, checkOut, {
              adults,
              children,
              childrenAges,
            });

            if (target === 'page') {
              const router = useRouter();
              await router.replace({
                path: `/listing/${listing.value.id}`,
                query: {
                  checkIn: typeof checkIn === 'string' ? checkIn : format(checkIn, 'yyyy-MM-dd'),
                  checkOut:
                    typeof checkOut === 'string' ? checkOut : format(checkOut, 'yyyy-MM-dd'),
                  adults: adults.toString(),
                  children: children.toString(),
                  childrenAges: childrenAges.map((age: number) => age?.toString() || ''),
                },
              });
            }
          }
        },
      );

      stopWatchers.push(() => regularWatcher());
    }
  };

  const initializePage = async (): Promise<void> => {
    const route = useRoute();
    const query = { ...route.query };

    if (listingType === 'REGULAR') {
      queryForGoBack.value = query;
    }

    const bookingQuery: IQueryBooking = parseBookingRouteQuery(query);

    try {
      const data = await fetchListingData();
      if (listingType === 'ALEAN') {
        initListingData(data as AleanHotelDescription, bookingQuery, 'ALEAN');
      } else {
        initListingData(data as ManualListingDataResponse, bookingQuery, 'MANUAL');
      }

      listingBookingStore.setBookingInfo(bookingQuery);
      mapLoaded.value = true;

      // Increment statistics after initialization
      await incrementViewStatistic();
    } catch (err) {
      error.value = err as Error;
      throw err;
    }

    // Setup watchers after initialization
    setupWatchers();
  };

  const cleanup = () => {
    // Stop all watchers
    stopWatchers.forEach((stop) => {
      if (typeof stop === 'function') {
        stop();
      }
    });

    // Clear listing data
    clearListingData();
  };

  // Auto-cleanup on unmount
  onBeforeUnmount(() => {
    cleanup();
  });

  return {
    // State
    isLoading,
    error,
    mapLoaded,
    access,
    shouldLoadAdminPanel,

    // Methods
    initializePage,
    cleanup,

    // Composed data
    listing,
    aleanListing,
    mainListingData,
    booking,
    bookingInfo,
  };
}
