import type { FiltersDTO } from '~/modules/Search/types/dto.types';
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types';
import { prisma } from '#server/db/prisma';
import { getListingsByIDs } from '#server/modules/listing';

export default defineEventHandler(async (event) => {
  const { IDs, booking } = await readBody<{
    IDs: number[];
    booking: BookingInfoDTO;
  }>(event);
  return getListingsByIDs(IDs, booking);
});
