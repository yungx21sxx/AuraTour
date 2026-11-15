import type { BookingAdminListItemResponse } from '#shared/types/response/booking.response';
import { ref } from 'vue';
import useBookingListFilters from '~/modules/Admin/Booking/composables/useBookingListFilters';
import useBookingListQuery from '~/modules/Admin/Booking/composables/useBookingListQuery';
import type { BookingListView } from '~/modules/Admin/Booking/model/bookingList.types';

export default function useBookingListPage() {
  const view = ref<BookingListView>('table');
  const filtersOpen = ref(false);
  const selectedBooking = ref<BookingAdminListItemResponse | null>(null);
  const detailsOpen = ref(false);
  const filters = useBookingListFilters();
  const list = useBookingListQuery({
    view,
    filters: filters.bookingFilters,
    filterKey: filters.filterKey,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
  });

  function openTableRow(_event: Event, row: { item: BookingAdminListItemResponse }) {
    selectedBooking.value = row.item;
    detailsOpen.value = true;
  }

  return {
    view,
    filtersOpen,
    selectedBooking,
    detailsOpen,
    openTableRow,
    ...filters,
    ...list,
  };
}
