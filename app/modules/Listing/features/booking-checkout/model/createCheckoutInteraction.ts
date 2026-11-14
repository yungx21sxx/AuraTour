// Общая половина двух чекаутов: даты, гости, модалка дат, флаги отправки.
// loadPrice и loadOffers остаются в своих сторах.

import type { LocationQuery } from 'vue-router';
import { formatLocalDate, formatStayQuery, parseStayQuery } from '#shared/booking/stayQuery';
import type {
  BookingDatesState,
  BookingPeopleCount,
} from '~/modules/Listing/entities/booking/model/checkout.types';

export function createCheckoutInteraction() {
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
  const submitSuccess = ref(false);

  function resetInteraction() {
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
    submitSuccess.value = false;
  }

  function applyStayQuery(query: LocationQuery) {
    const stay = parseStayQuery(query);
    bookingDates.value = {
      checkIn: stay.checkIn,
      checkOut: stay.checkOut,
    };
    peopleCount.value = {
      adults: stay.adults,
      children: stay.children,
      childrenAges: [...stay.childrenAges],
    };
  }

  function handleDateSave(dates: { from: Date; to: Date }) {
    bookingDates.value.checkIn = dates.from;
    bookingDates.value.checkOut = dates.to;
  }

  function stayQuery() {
    return formatStayQuery({
      checkIn: bookingDates.value.checkIn,
      checkOut: bookingDates.value.checkOut,
      adults: peopleCount.value.adults,
      children: peopleCount.value.children,
      childrenAges: peopleCount.value.childrenAges,
    });
  }

  function stayApiDates() {
    if (!bookingDates.value.checkIn || !bookingDates.value.checkOut) {
      return null;
    }

    return {
      checkIn: formatLocalDate(bookingDates.value.checkIn),
      checkOut: formatLocalDate(bookingDates.value.checkOut),
    };
  }

  return {
    bookingDates,
    peopleCount,
    dateModalOpen,
    submitPending,
    submitError,
    submitSuccess,
    resetInteraction,
    applyStayQuery,
    handleDateSave,
    stayQuery,
    stayApiDates,
  };
}
