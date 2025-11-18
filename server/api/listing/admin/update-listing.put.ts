import { prisma } from '#server/service/prisma.service';
import listingsService from '#server/service/listings.service';
import type { ListingCreateDTO } from '~/modules/Admin/ListingCRUD/types/dto.types';
import { CacheUtils } from '#server/utils/cache.utils';

export default defineEventHandler(async (event) => {
  const { listing, id, manualListingId } = await readBody<{
    listing: ListingCreateDTO;
    id: number;
    manualListingId: number;
  }>(event, { strict: true });

  const updatedListing = await listingsService.updateListing(
    listing,
    id,
    manualListingId,
    listing.rooms.length > 0,
    event.context.user.role,
  );
  //@ts-ignore
  const updatedRooms = await listingsService.updateRooms(listing.rooms, manualListingId);
  CacheUtils.updateCache().then(() => console.log('Listing and cache updated: ' + new Date()));
  return updatedListing;
});
