import type { BookingCreateDTO } from '~/modules/Listing/entities/listing/model/dto.types';
import type { ListingBookingItemAdminResponse } from '~/shared/types/booking-admin';

export const ListingBookingApi = {
  fetchBookings(listingId: number): Promise<{
    bookings: ListingBookingItemAdminResponse[];
  }> {
    return $fetch(`/api/bookings/listing/${listingId}`);
  },

  createBooking(dto: BookingCreateDTO) {
    return $fetch('/api/bookings/create', {
      method: 'POST',
      body: dto,
    });
  },

  updateBooking(dto: BookingCreateDTO, bookingId: number) {
    return $fetch(`/api/bookings/update/${bookingId}`, {
      method: 'PUT',
      body: dto,
    });
  },
};
