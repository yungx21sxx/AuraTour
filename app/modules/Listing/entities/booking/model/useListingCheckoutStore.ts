import type { ManualListingDataResponse } from '#shared/types/response/listing.response';
import { defineStore } from 'pinia';
import type { LocationQuery } from 'vue-router';
import { useBookingQueryUtils } from '~/modules/Booking';
import {
  createBookingDatesState,
  createBookingPeopleCount,
  getFormattedBookingQuery,
  normalizeRequestErrorMessage,
  parsePositiveNumber,
} from '~/modules/Listing/entities/booking/model/checkout.helpers';
import type {
  BookingDatesState,
  BookingFormData,
  BookingPeopleCount,
  ManualBookingCalculationResponse,
} from '~/modules/Listing/entities/booking/model/checkout.types';

export const useListingCheckoutStore = defineStore('listing-manual-checkout', () => {
  const requestFetch = useRequestFetch();
  const { formatBookingQueryForUrl } = useBookingQueryUtils();

  const listingId = ref<number | null>(null);
  const roomId = ref<number | null>(null);
  const listingData = ref<ManualListingDataResponse | null>(null);
  const listingError = ref(false);

  const bookingDates = ref<BookingDatesState>({
    checkIn: null,
    checkOut: null,
  });
  const peopleCount = ref<BookingPeopleCount>({
    adults: 2,
    children: 0,
    childrenAges: [],
  });

  const dateModalOpen = ref(false);
  const submitPending = ref(false);
  const submitError = ref(false);
  const priceLoading = ref(false);
  const priceError = ref('');
  const priceResult = ref<ManualBookingCalculationResponse | null>(null);
  const submitSuccess = ref(false);

  const selectedRoom = computed(() => {
    if (!listingData.value || !roomId.value) {
      return null;
    }

    return listingData.value.rooms.find((room) => room.id === roomId.value) ?? null;
  });

  const backLink = computed(() => {
    return {
      path: `/listing/${listingId.value}`,
      query: formatBookingQueryForUrl(
        bookingDates.value.checkIn,
        bookingDates.value.checkOut,
        peopleCount.value.adults,
        peopleCount.value.children,
        peopleCount.value.childrenAges,
      ),
    };
  });

  function resetState() {
    listingId.value = null;
    roomId.value = null;
    listingData.value = null;
    listingError.value = false;
    bookingDates.value = {
      checkIn: null,
      checkOut: null,
    };
    peopleCount.value = {
      adults: 2,
      children: 0,
      childrenAges: [],
    };
    dateModalOpen.value = false;
    submitPending.value = false;
    submitError.value = false;
    priceLoading.value = false;
    priceError.value = '';
    priceResult.value = null;
    submitSuccess.value = false;
  }

  async function initialize(query: LocationQuery) {
    resetState();

    const parsedListingId = parsePositiveNumber(query.listingId);
    if (!parsedListingId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Не указан объект для бронирования',
      });
    }

    listingId.value = parsedListingId;
    roomId.value = parsePositiveNumber(query.roomId);
    bookingDates.value = createBookingDatesState(query);
    peopleCount.value = createBookingPeopleCount(query);

    try {
      listingData.value = await requestFetch<ManualListingDataResponse>(
        `/api/listing/${listingId.value}`,
      );
      listingError.value = false;
    } catch (error) {
      console.error('Ошибка загрузки данных объекта для бронирования:', error);
      listingData.value = null;
      listingError.value = true;
    }
  }

  async function syncRouteQuery() {
    const router = useRouter();

    await router.replace({
      path: '/booking/listing',
      query: {
        listingId: String(listingId.value),
        ...(roomId.value ? { roomId: String(roomId.value) } : {}),
        ...getFormattedBookingQuery(bookingDates.value, peopleCount.value),
      },
    });
  }

  function handleDateSave(dates: { from: Date; to: Date }) {
    bookingDates.value.checkIn = dates.from;
    bookingDates.value.checkOut = dates.to;
  }

  async function loadPrice() {
    if (!bookingDates.value.checkIn || !bookingDates.value.checkOut) {
      priceResult.value = null;
      priceError.value = '';
      return;
    }

    if (listingData.value?.isHotelType && !roomId.value) {
      priceResult.value = null;
      priceError.value = 'Для этого объекта нужно выбрать конкретный номер.';
      return;
    }

    try {
      priceLoading.value = true;
      priceError.value = '';

      priceResult.value = await $fetch<ManualBookingCalculationResponse>(
        '/api/booking/listing/calculate',
        {
          method: 'POST',
          body: {
            listingId: listingId.value,
            roomId: roomId.value,
            checkIn: bookingDates.value.checkIn.toISOString().slice(0, 10),
            checkOut: bookingDates.value.checkOut.toISOString().slice(0, 10),
            adults: peopleCount.value.adults,
            childrenAges: peopleCount.value.childrenAges,
          },
        },
      );
    } catch (error) {
      priceResult.value = null;
      priceError.value = normalizeRequestErrorMessage(
        error,
        'Не удалось рассчитать стоимость бронирования.',
      );
    } finally {
      priceLoading.value = false;
    }
  }

  async function submitBooking(formData: BookingFormData) {
    if (!bookingDates.value.checkIn || !bookingDates.value.checkOut || !priceResult.value) {
      return;
    }

    try {
      submitPending.value = true;
      submitError.value = false;

      await $fetch('/api/booking/listing/checkout', {
        method: 'POST',
        body: {
          listingId: listingId.value,
          roomId: roomId.value,
          checkIn: bookingDates.value.checkIn.toISOString().slice(0, 10),
          checkOut: bookingDates.value.checkOut.toISOString().slice(0, 10),
          adults: peopleCount.value.adults,
          childrenAges: peopleCount.value.childrenAges,
          ...formData,
        },
      });

      submitSuccess.value = true;
    } catch (error) {
      console.error('Ошибка при создании бронирования:', error);
      submitError.value = true;
    } finally {
      submitPending.value = false;
    }
  }

  return {
    listingId,
    roomId,
    listingData,
    listingError,
    bookingDates,
    peopleCount,
    dateModalOpen,
    submitPending,
    submitError,
    priceLoading,
    priceError,
    priceResult,
    submitSuccess,
    selectedRoom,
    backLink,
    initialize,
    resetState,
    syncRouteQuery,
    handleDateSave,
    loadPrice,
    submitBooking,
  };
});
