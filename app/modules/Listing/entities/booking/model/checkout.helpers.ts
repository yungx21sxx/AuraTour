import type { LocationQuery } from 'vue-router';

import { useBookingQueryUtils } from '~/modules/Booking';
import type {
  BookingDatesState,
  BookingFormData,
  BookingPeopleCount,
  RequestErrorLike,
} from '~/modules/Listing/entities/booking/model/checkout.types';

export function parsePositiveNumber(value: unknown) {
  const parsedValue = Number(value);
  return Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : null;
}

export function createBookingDatesState(query: LocationQuery): BookingDatesState {
  return {
    checkIn: query.checkIn ? new Date(String(query.checkIn)) : null,
    checkOut: query.checkOut ? new Date(String(query.checkOut)) : null,
  };
}

export function createBookingPeopleCount(query: LocationQuery): BookingPeopleCount {
  const adults = Number(query.adults || 2);
  const rawChildrenAges = Array.isArray(query.childrenAges)
    ? query.childrenAges
    : query.childrenAges
      ? [query.childrenAges]
      : [];

  const childrenAges = rawChildrenAges
    .map((age) => Number(age))
    .filter((age) => !Number.isNaN(age));

  return {
    adults: Number.isNaN(adults) || adults <= 0 ? 2 : adults,
    children: childrenAges.length,
    childrenAges,
  };
}

export function getFormattedBookingQuery(
  bookingDates: BookingDatesState,
  peopleCount: BookingPeopleCount,
) {
  const { formatBookingQueryForUrl } = useBookingQueryUtils();

  return formatBookingQueryForUrl(
    bookingDates.checkIn,
    bookingDates.checkOut,
    peopleCount.adults,
    peopleCount.children,
    peopleCount.childrenAges,
  );
}

export function normalizeRequestErrorMessage(error: unknown, fallbackMessage: string) {
  const requestError = error as RequestErrorLike;

  return requestError.data?.message || requestError.statusMessage || fallbackMessage;
}

export function createEmptyBookingFormData(): BookingFormData {
  return {
    userName: '',
    userSurname: '',
    userPhone: '',
    userEmail: '',
    comment: '',
    transfer: false,
    transferComment: '',
    guests: [],
  };
}
