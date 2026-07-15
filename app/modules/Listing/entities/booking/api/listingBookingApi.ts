import type { BookingCreateDTO } from '#shared/types/dto/booking.dto';
import type { ListingBookingItemAdminResponse } from '~/common/types/booking-admin';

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
