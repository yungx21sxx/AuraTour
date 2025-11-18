import listingsService from '#server/service/listings.service';
import type { IListingMapResponse } from '#shared/types/response/listing.response';
import type { FiltersDTO } from '#shared/types/dto/filters.dto';
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types';

export default defineEventHandler(async (event) => {
  const { filters, booking } = await readBody<{
    filters: FiltersDTO;
    booking: BookingInfoDTO;
  }>(event);
  return listingsService.searchFilteredListings<IListingMapResponse>(
    booking,
    filters,
    'popularity',
    'map',
    1,
    null,
  );
});
