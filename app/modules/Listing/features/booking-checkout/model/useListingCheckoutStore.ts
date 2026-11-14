import type { ManualListingDataResponse } from '#shared/types/response/listing.response';
import { defineStore } from 'pinia';
import type { LocationQuery } from 'vue-router';
import { parsePositiveNumber } from '~/modules/Listing/entities/booking/model/checkout.helpers';
import type {
  BookingFormData,
  ManualBookingCalculationResponse,
} from '~/modules/Listing/entities/booking/model/checkout.types';
import { createCheckoutInteraction } from '~/modules/Listing/features/booking-checkout/model/createCheckoutInteraction';
import { apiFetch, readApiErrorMessage } from '~/common/api/client';

// Чекаут своего объекта. Цену на карточке не использует:
// каждый показ и отправка заново спрашивают /api/booking/listing/*.
export const useListingCheckoutStore = defineStore('listing-manual-checkout', () => {
  const interaction = createCheckoutInteraction();

  const listingId = ref<number | null>(null);
  const roomId = ref<number | null>(null);
  const listingData = ref<ManualListingDataResponse | null>(null);
  const listingError = ref(false);
  const priceLoading = ref(false);
  const priceError = ref('');
  const priceResult = ref<ManualBookingCalculationResponse | null>(null);

  const selectedRoom = computed(() => {
    if (!listingData.value || !roomId.value) {
      return null;
    }

    return listingData.value.rooms.find((room) => room.id === roomId.value) ?? null;
  });

  const backLink = computed(() => {
    return {
      path: `/listing/${listingId.value}`,
      query: interaction.stayQuery(),
    };
  });

  function resetState() {
    listingId.value = null;
    roomId.value = null;
    listingData.value = null;
    listingError.value = false;
    priceLoading.value = false;
    priceError.value = '';
    priceResult.value = null;
    interaction.resetInteraction();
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
    interaction.applyStayQuery(query);

    try {
      listingData.value = await apiFetch<ManualListingDataResponse>(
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
        ...interaction.stayQuery(),
      },
    });
  }

  async function loadPrice() {
    const dates = interaction.stayApiDates();
    if (!dates) {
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

      priceResult.value = await apiFetch<ManualBookingCalculationResponse>(
        '/api/booking/listing/calculate',
        {
          method: 'POST',
          body: {
            listingId: listingId.value,
            roomId: roomId.value,
            checkIn: dates.checkIn,
            checkOut: dates.checkOut,
            adults: interaction.peopleCount.value.adults,
            childrenAges: interaction.peopleCount.value.childrenAges,
          },
        },
      );
    } catch (error) {
      priceResult.value = null;
      priceError.value = readApiErrorMessage(
        error,
        'Не удалось рассчитать стоимость бронирования.',
      );
    } finally {
      priceLoading.value = false;
    }
  }

  async function submitBooking(formData: BookingFormData) {
    const dates = interaction.stayApiDates();
    if (!dates || !priceResult.value) {
      return;
    }

    try {
      interaction.submitPending.value = true;
      interaction.submitError.value = false;

      await apiFetch('/api/booking/listing/checkout', {
        method: 'POST',
        body: {
          listingId: listingId.value,
          roomId: roomId.value,
          checkIn: dates.checkIn,
          checkOut: dates.checkOut,
          adults: interaction.peopleCount.value.adults,
          childrenAges: interaction.peopleCount.value.childrenAges,
          ...formData,
        },
      });

      interaction.submitSuccess.value = true;
    } catch (error) {
      console.error('Ошибка при создании бронирования:', error);
      interaction.submitError.value = true;
    } finally {
      interaction.submitPending.value = false;
    }
  }

  return {
    listingId,
    roomId,
    listingData,
    listingError,
    bookingDates: interaction.bookingDates,
    peopleCount: interaction.peopleCount,
    dateModalOpen: interaction.dateModalOpen,
    submitPending: interaction.submitPending,
    submitError: interaction.submitError,
    priceLoading,
    priceError,
    priceResult,
    submitSuccess: interaction.submitSuccess,
    selectedRoom,
    backLink,
    initialize,
    resetState,
    syncRouteQuery,
    handleDateSave: interaction.handleDateSave,
    loadPrice,
    submitBooking,
  };
});
