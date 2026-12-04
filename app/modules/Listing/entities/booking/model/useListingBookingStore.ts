// Черновик проживания на странице объекта: только даты и гости.
// Календарь, галерея и чекаут здесь не живут.
// На /booking/* эти данные читаются заново из query, а не из этого стора.

import type { Stay } from '#shared/booking/stayQuery'

import { defineStore } from 'pinia'

export type ListingBookingState = Stay

function createDefaultStay(): Stay {
  return {
    checkIn: null,
    checkOut: null,
    adults: 2,
    children: 0,
    childrenAges: []
  }
}

export const useListingBookingStore = defineStore('listing-booking', () => {
  const booking = ref<Stay>(createDefaultStay())

  const bookingInfo = computed<Stay>(() => {
    return {
      checkIn: booking.value.checkIn,
      checkOut: booking.value.checkOut,
      adults: booking.value.adults,
      children: booking.value.children,
      childrenAges: booking.value.childrenAges
    }
  })

  const hasBookingDates = computed(() => {
    return Boolean(booking.value.checkIn && booking.value.checkOut)
  })

  function setStay(nextStay: Stay) {
    booking.value = {
      checkIn: nextStay.checkIn,
      checkOut: nextStay.checkOut,
      adults: nextStay.adults > 0
        ? nextStay.adults
        : 2,
      children: nextStay.childrenAges.length,
      childrenAges: [...nextStay.childrenAges]
    }
  }

  function setDates(checkIn: Date | null, checkOut: Date | null) {
    booking.value.checkIn = checkIn
    booking.value.checkOut = checkOut
  }

  function setGuests(guests: Pick<Stay, 'adults' | 'children' | 'childrenAges'>) {
    booking.value.adults = guests.adults > 0
      ? guests.adults
      : 2
    booking.value.childrenAges = [...guests.childrenAges]
    booking.value.children = guests.childrenAges.length
  }

  function resetBookingState() {
    booking.value = createDefaultStay()
  }

  return {
    booking,
    bookingInfo,
    hasBookingDates,
    setStay,
    setDates,
    setGuests,
    resetBookingState
  }
})
