import { defineStore } from 'pinia';

import type { AleanCalculatedPrice } from '#shared/types/response/alean.response';
import type { IQueryBooking } from '~/modules/Booking/types/query.types';

export interface ListingBookingState {
  checkIn: Date | null;
  checkOut: Date | null;
  adults: number;
  children: number;
  childrenAges: number[];
}

export interface ListingBookingUiState {
  isDatePickerOpen: boolean;
  isBookingModalOpen: boolean;
}

export interface ListingBookingSelectionState {
  roomId: number | null;
  packet: AleanCalculatedPrice | null;
}

function createDefaultBookingState(): ListingBookingState {
  return {
    checkIn: null,
    checkOut: null,
    adults: 2,
    children: 0,
    childrenAges: [],
  };
}

function createDefaultUiState(): ListingBookingUiState {
  return {
    isDatePickerOpen: false,
    isBookingModalOpen: false,
  };
}

function createDefaultSelectionState(): ListingBookingSelectionState {
  return {
    roomId: null,
    packet: null,
  };
}

function pluralize(value: number, forms: [string, string, string]) {
  if (value % 10 === 1 && value % 100 !== 11) {
    return forms[0];
  }

  if (value % 10 >= 2 && value % 10 <= 4 && (value % 100 < 10 || value % 100 >= 20)) {
    return forms[1];
  }

  return forms[2];
}

function describeGroup(adults: number, children: number) {
  const adultsLabel = `${adults} ${pluralize(adults, ['взрослый', 'взрослых', 'взрослых'])}`;
  const childrenLabel =
    children > 0 ? `, ${children} ${pluralize(children, ['ребенок', 'ребенка', 'детей'])}` : '';

  return `${adultsLabel}${childrenLabel}`;
}

export const useListingBookingStore = defineStore('listing-booking', () => {
  const booking = ref<ListingBookingState>(createDefaultBookingState());
  const ui = ref<ListingBookingUiState>(createDefaultUiState());
  const selection = ref<ListingBookingSelectionState>(createDefaultSelectionState());

  const bookingInfo = computed<IQueryBooking>(() => {
    return {
      checkIn: booking.value.checkIn,
      checkOut: booking.value.checkOut,
      adults: booking.value.adults,
      children: booking.value.children,
      childrenAges: booking.value.childrenAges,
    };
  });

  const hasBookingDates = computed(() => {
    return Boolean(booking.value.checkIn && booking.value.checkOut);
  });

  const describedGroup = computed(() => {
    const childrenCount =
      booking.value.childrenAges.length > 0
        ? booking.value.childrenAges.length
        : booking.value.children;

    return describeGroup(booking.value.adults, childrenCount);
  });

  function setBookingInfo(parsedQuery: IQueryBooking) {
    booking.value = {
      checkIn: parsedQuery.checkIn ?? null,
      checkOut: parsedQuery.checkOut ?? null,
      adults: parsedQuery.adults === 0 ? 2 : parsedQuery.adults,
      children:
        parsedQuery.childrenAges.length > 0
          ? parsedQuery.childrenAges.length
          : parsedQuery.children,
      childrenAges: [...parsedQuery.childrenAges],
    };
  }

  function setDates(checkIn: Date | null, checkOut: Date | null) {
    booking.value.checkIn = checkIn;
    booking.value.checkOut = checkOut;
  }

  function setGuests(guests: Pick<ListingBookingState, 'adults' | 'children' | 'childrenAges'>) {
    booking.value.adults = guests.adults;
    booking.value.children = guests.children;
    booking.value.childrenAges = [...guests.childrenAges];
  }

  function openDatePicker() {
    ui.value.isDatePickerOpen = true;
  }

  function closeDatePicker(checkIn?: Date | null, checkOut?: Date | null) {
    if (checkIn && checkOut) {
      setDates(checkIn, checkOut);
    }

    ui.value.isDatePickerOpen = false;
  }

  function openBookingModal(roomId?: number, packet?: AleanCalculatedPrice) {
    if (typeof roomId === 'number') {
      selection.value.roomId = roomId;
    }

    if (packet) {
      selection.value.packet = packet;
    }

    ui.value.isBookingModalOpen = true;
  }

  function closeBookingModal() {
    ui.value.isBookingModalOpen = false;
  }

  function resetBookingState() {
    booking.value = createDefaultBookingState();
    ui.value = createDefaultUiState();
    selection.value = createDefaultSelectionState();
  }

  return {
    booking,
    ui,
    selection,
    bookingInfo,
    hasBookingDates,
    describedGroup,
    setBookingInfo,
    setDates,
    setGuests,
    openDatePicker,
    closeDatePicker,
    openBookingModal,
    closeBookingModal,
    resetBookingState,
  };
});
