import type { BookingCreateDTO } from '#shared/types/dto/booking.dto';
import { apiFetch } from '~/common/api/client';
import type { ListingBookingItemAdminResponse } from '~/common/types/booking-admin';

export const ListingBookingApi = {
  fetchBookings(listingId: number): Promise<{
    bookings: ListingBookingItemAdminResponse[];
  }> {
    return apiFetch(`/api/bookings/listing/${listingId}`, { alerts: { error: true } });
  },

  createBooking(dto: BookingCreateDTO) {
    return apiFetch('/api/bookings/create', {
      method: 'POST',
      body: dto,
      alerts: true,
    });
  },

  updateBooking(dto: BookingCreateDTO, bookingId: number) {
    return apiFetch(`/api/bookings/update/${bookingId}`, {
      method: 'PUT',
      body: dto,
      alerts: true,
    });
  },
};
