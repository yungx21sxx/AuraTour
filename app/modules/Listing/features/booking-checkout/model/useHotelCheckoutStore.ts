import type { AleanHotelDescription } from '#shared/types/response/alean.response';
import { defineStore } from 'pinia';
import type { LocationQuery } from 'vue-router';
import { parsePositiveNumber } from '~/modules/Listing/entities/booking/model/checkout.helpers';
import type {
  BookingFormData,
  HotelBookingCalculationResponse,
} from '~/modules/Listing/entities/booking/model/checkout.types';
import { createCheckoutInteraction } from '~/modules/Listing/features/booking-checkout/model/createCheckoutInteraction';
import { apiFetch, readApiErrorMessage } from '~/common/api/client';

// Чекаут отеля Alean. Тариф с карточки номера приходит как packetId и roomPlacingId.
export const useHotelCheckoutStore = defineStore('listing-hotel-checkout', () => {
  const interaction = createCheckoutInteraction();

  const cid = ref('');
  const roomId = ref<number | null>(null);
  const hotelData = ref<AleanHotelDescription | null>(null);
  const hotelError = ref(false);
  const offersLoading = ref(false);
  const offersError = ref('');
  const calculation = ref<HotelBookingCalculationResponse | null>(null);
  const selectedOfferKey = ref<string | null>(null);
  const preferredPacketId = ref<string | null>(null);
  const preferredRoomPlacingId = ref<string | null>(null);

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
      query: interaction.stayQuery(),
    };
  });

  function resetState() {
    interaction.resetInteraction();
    offersLoading.value = false;
    offersError.value = '';
    calculation.value = null;
    selectedOfferKey.value = null;
    preferredPacketId.value = null;
    preferredRoomPlacingId.value = null;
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
    preferredPacketId.value = String(query.packetId || '').trim() || null;
    preferredRoomPlacingId.value = String(query.roomPlacingId || '').trim() || null;
    interaction.applyStayQuery(query);

    try {
      hotelData.value = await apiFetch<AleanHotelDescription>(`/api/alean/hotel/${cid.value}`);
      hotelError.value = false;
    } catch (error) {
      console.error('Ошибка загрузки данных отеля для бронирования:', error);
      hotelData.value = null;
      hotelError.value = true;
    }
  }

  function rememberOffer(packetId: string, roomPlacingId: string) {
    preferredPacketId.value = packetId;
    preferredRoomPlacingId.value = roomPlacingId;
  }

  async function syncRouteQuery() {
    const router = useRouter();

    await router.replace({
      path: '/booking/hotel',
      query: {
        cid: cid.value,
        roomId: String(roomId.value),
        ...(preferredPacketId.value ? { packetId: preferredPacketId.value } : {}),
        ...(preferredRoomPlacingId.value ? { roomPlacingId: preferredRoomPlacingId.value } : {}),
        ...interaction.stayQuery(),
      },
    });
  }

  async function loadOffers() {
    const dates = interaction.stayApiDates();
    if (!dates || !roomId.value) {
      calculation.value = null;
      offersError.value = '';
      selectedOfferKey.value = null;
      return;
    }

    try {
      offersLoading.value = true;
      offersError.value = '';

      calculation.value = await apiFetch<HotelBookingCalculationResponse>(
        '/api/booking/hotel/calculate',
        {
          method: 'POST',
          body: {
            cid: cid.value,
            roomId: roomId.value,
            checkIn: dates.checkIn,
            checkOut: dates.checkOut,
            adults: interaction.peopleCount.value.adults,
            childrenAges: interaction.peopleCount.value.childrenAges,
          },
        },
      );

      const offers = calculation.value.offers;
      const matchedOffer = offers.find(
        (offer) =>
          offer.packetId === preferredPacketId.value &&
          offer.roomPlacingId === preferredRoomPlacingId.value,
      );
      const chosenOffer = matchedOffer ?? offers[0] ?? null;
      selectedOfferKey.value = chosenOffer?.offerKey ?? null;
      preferredPacketId.value = chosenOffer?.packetId ?? preferredPacketId.value;
      preferredRoomPlacingId.value = chosenOffer?.roomPlacingId ?? preferredRoomPlacingId.value;
    } catch (error) {
      calculation.value = null;
      selectedOfferKey.value = null;
      offersError.value = readApiErrorMessage(error, 'Не удалось получить актуальные тарифы.');
    } finally {
      offersLoading.value = false;
    }
  }

  async function submitBooking(formData: BookingFormData) {
    const dates = interaction.stayApiDates();
    if (!dates || !selectedOfferKey.value || !roomId.value) {
      return;
    }

    try {
      interaction.submitPending.value = true;
      interaction.submitError.value = false;

      await apiFetch('/api/booking/hotel/checkout', {
        method: 'POST',
        body: {
          cid: cid.value,
          roomId: roomId.value,
          offerKey: selectedOfferKey.value,
          checkIn: dates.checkIn,
          checkOut: dates.checkOut,
          adults: interaction.peopleCount.value.adults,
          childrenAges: interaction.peopleCount.value.childrenAges,
          ...formData,
        },
      });

      interaction.submitSuccess.value = true;
    } catch (error) {
      console.error('Ошибка при создании бронирования отеля:', error);
      interaction.submitError.value = true;
    } finally {
      interaction.submitPending.value = false;
    }
  }

  return {
    cid,
    roomId,
    hotelData,
    hotelError,
    bookingDates: interaction.bookingDates,
    peopleCount: interaction.peopleCount,
    dateModalOpen: interaction.dateModalOpen,
    offersLoading,
    offersError,
    calculation,
    selectedOfferKey,
    submitPending: interaction.submitPending,
    submitError: interaction.submitError,
    submitSuccess: interaction.submitSuccess,
    selectedRoom,
    selectedOffer,
    selectedRoomPhoto,
    backLink,
    initialize,
    resetState,
    rememberOffer,
    syncRouteQuery,
    handleDateSave: interaction.handleDateSave,
    loadOffers,
    submitBooking,
  };
});
