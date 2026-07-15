import type { AleanHotelDescription } from '#shared/types/response/alean.response';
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
  HotelBookingCalculationResponse,
} from '~/modules/Listing/entities/booking/model/checkout.types';

export const useHotelCheckoutStore = defineStore('listing-hotel-checkout', () => {
  const requestFetch = useRequestFetch();

  const cid = ref('');
  const roomId = ref<number | null>(null);
  const hotelData = ref<AleanHotelDescription | null>(null);
  const hotelError = ref(false);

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
  const offersLoading = ref(false);
  const offersError = ref('');
  const calculation = ref<HotelBookingCalculationResponse | null>(null);
  const selectedOfferKey = ref<string | null>(null);
  const submitPending = ref(false);
  const submitError = ref(false);
  const submitSuccess = ref(false);

  const { formatBookingQueryForUrl } = useBookingQueryUtils();

  const selectedRoom = computed(() => {
    if (!hotelData.value || !roomId.value) {
      return null;
    }

    return hotelData.value.RoomCategoryList.find((room) => room.id === roomId.value) ?? null;
  });

  const selectedOffer = computed(() => {
    if (!calculation.value || !selectedOfferKey.value) {
      return null;
    }

    return (
      calculation.value.offers.find((offer) => offer.offerKey === selectedOfferKey.value) ?? null
    );
  });

  const selectedRoomPhoto = computed(() => {
    return selectedRoom.value?.RoomImageList?.[0]?.Url ?? null;
  });

  const backLink = computed(() => {
    return {
      path: `/hotel/${cid.value}`,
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
    offersLoading.value = false;
    offersError.value = '';
    calculation.value = null;
    selectedOfferKey.value = null;
    submitPending.value = false;
    submitError.value = false;
    submitSuccess.value = false;
    hotelData.value = null;
    hotelError.value = false;
  }

  async function initialize(query: LocationQuery) {
    resetState();

    const parsedCid = String(query.cid || '').trim();
    const parsedRoomId = parsePositiveNumber(query.roomId);

    if (!parsedCid) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Не указан отель для бронирования',
      });
    }

    if (!parsedRoomId) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Не указан номер отеля для бронирования',
      });
    }

    cid.value = parsedCid;
    roomId.value = parsedRoomId;
    bookingDates.value = createBookingDatesState(query);
    peopleCount.value = createBookingPeopleCount(query);

    try {
      hotelData.value = await requestFetch<AleanHotelDescription>(`/api/alean/hotel/${cid.value}`);
      hotelError.value = false;
    } catch (error) {
      console.error('Ошибка загрузки данных отеля для бронирования:', error);
      hotelData.value = null;
      hotelError.value = true;
    }
  }

  async function syncRouteQuery() {
    const router = useRouter();

    await router.replace({
      path: '/booking/hotel',
      query: {
        cid: cid.value,
        roomId: String(roomId.value),
        ...getFormattedBookingQuery(bookingDates.value, peopleCount.value),
      },
    });
  }

  function handleDateSave(dates: { from: Date; to: Date }) {
    bookingDates.value.checkIn = dates.from;
    bookingDates.value.checkOut = dates.to;
  }

  async function loadOffers() {
    if (!bookingDates.value.checkIn || !bookingDates.value.checkOut || !roomId.value) {
      calculation.value = null;
      offersError.value = '';
      selectedOfferKey.value = null;
      return;
    }

    try {
      offersLoading.value = true;
      offersError.value = '';

      calculation.value = await $fetch<HotelBookingCalculationResponse>(
        '/api/booking/hotel/calculate',
        {
          method: 'POST',
          body: {
            cid: cid.value,
            roomId: roomId.value,
            checkIn: bookingDates.value.checkIn.toISOString().slice(0, 10),
            checkOut: bookingDates.value.checkOut.toISOString().slice(0, 10),
            adults: peopleCount.value.adults,
            childrenAges: peopleCount.value.childrenAges,
          },
        },
      );

      selectedOfferKey.value = calculation.value.offers[0]?.offerKey ?? null;
    } catch (error) {
      calculation.value = null;
      selectedOfferKey.value = null;
      offersError.value = normalizeRequestErrorMessage(
        error,
        'Не удалось получить актуальные тарифы.',
      );
    } finally {
      offersLoading.value = false;
    }
  }

  async function submitBooking(formData: BookingFormData) {
    if (
      !bookingDates.value.checkIn ||
      !bookingDates.value.checkOut ||
      !selectedOfferKey.value ||
      !roomId.value
    ) {
      return;
    }

    try {
      submitPending.value = true;
      submitError.value = false;

      await $fetch('/api/booking/hotel/checkout', {
        method: 'POST',
        body: {
          cid: cid.value,
          roomId: roomId.value,
          offerKey: selectedOfferKey.value,
          checkIn: bookingDates.value.checkIn.toISOString().slice(0, 10),
          checkOut: bookingDates.value.checkOut.toISOString().slice(0, 10),
          adults: peopleCount.value.adults,
          childrenAges: peopleCount.value.childrenAges,
          ...formData,
        },
      });

      submitSuccess.value = true;
    } catch (error) {
      console.error('Ошибка при создании бронирования отеля:', error);
      submitError.value = true;
    } finally {
      submitPending.value = false;
    }
  }

  return {
    cid,
    roomId,
    hotelData,
    hotelError,
    bookingDates,
    peopleCount,
    dateModalOpen,
    offersLoading,
    offersError,
    calculation,
    selectedOfferKey,
    submitPending,
    submitError,
    submitSuccess,
    selectedRoom,
    selectedOffer,
    selectedRoomPhoto,
    backLink,
    initialize,
    resetState,
    syncRouteQuery,
    handleDateSave,
    loadOffers,
    submitBooking,
  };
});
