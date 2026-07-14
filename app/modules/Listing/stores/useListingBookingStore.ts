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

interface ListingBookingStoreState {
  booking: ListingBookingState;
  ui: ListingBookingUiState;
  selection: ListingBookingSelectionState;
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

function describeGroup(adults: number, children: number): string {
  function pluralize(n: number, forms: [string, string, string]): string {
    if (n % 10 === 1 && n % 100 !== 11) {
      return forms[0];
    }

    if (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20)) {
      return forms[1];
    }

    return forms[2];
  }

  const adultsLabel = `${adults} ${pluralize(adults, ['взрослый', 'взрослых', 'взрослых'])}`;
  const childrenLabel =
    children > 0 ? `, ${children} ${pluralize(children, ['ребенок', 'ребенка', 'детей'])}` : '';

  return `${adultsLabel}${childrenLabel}`;
}

export const useListingBookingStore = defineStore('listing-booking', {
  state: (): ListingBookingStoreState => ({
    booking: createDefaultBookingState(),
    ui: createDefaultUiState(),
    selection: createDefaultSelectionState(),
  }),

  getters: {
    bookingInfo(state): IQueryBooking {
      return {
        checkIn: state.booking.checkIn,
        checkOut: state.booking.checkOut,
        adults: state.booking.adults,
        children: state.booking.children,
        childrenAges: state.booking.childrenAges,
      };
    },

    hasBookingDates(state): boolean {
      return Boolean(state.booking.checkIn && state.booking.checkOut);
    },

    describedGroup(state): string {
      const childrenCount =
        state.booking.childrenAges.length > 0
          ? state.booking.childrenAges.length
          : state.booking.children;

      return describeGroup(state.booking.adults, childrenCount);
    },
  },

  actions: {
    setBookingInfo(parsedQuery: IQueryBooking) {
      this.booking = {
        checkIn: parsedQuery.checkIn ?? null,
        checkOut: parsedQuery.checkOut ?? null,
        adults: parsedQuery.adults === 0 ? 2 : parsedQuery.adults,
        children:
          parsedQuery.childrenAges.length > 0
            ? parsedQuery.childrenAges.length
            : parsedQuery.children,
        childrenAges: [...parsedQuery.childrenAges],
      };
    },

    setDates(checkIn: Date | null, checkOut: Date | null) {
      this.booking.checkIn = checkIn;
      this.booking.checkOut = checkOut;
    },

    setGuests(guests: Pick<ListingBookingState, 'adults' | 'children' | 'childrenAges'>) {
      this.booking.adults = guests.adults;
      this.booking.children = guests.children;
      this.booking.childrenAges = [...guests.childrenAges];
    },

    openDatePicker() {
      this.ui.isDatePickerOpen = true;
    },

    closeDatePicker(checkIn?: Date | null, checkOut?: Date | null) {
      if (checkIn && checkOut) {
        this.setDates(checkIn, checkOut);
      }

      this.ui.isDatePickerOpen = false;
    },

    openBookingModal(roomId?: number, packet?: AleanCalculatedPrice) {
      if (typeof roomId === 'number') {
        this.selection.roomId = roomId;
      }

      if (packet) {
        this.selection.packet = packet;
      }

      this.ui.isBookingModalOpen = true;
    },

    closeBookingModal() {
      this.ui.isBookingModalOpen = false;
    },

    resetBookingState() {
      this.booking = createDefaultBookingState();
      this.ui = createDefaultUiState();
      this.selection = createDefaultSelectionState();
    },
  },
});
