import listingsService from '#server/service/listings.service';
import { CacheUtils } from '#server/utils/cache.utils';
import type { ListingCreateDTO } from '~/modules/Admin/ListingCRUD/types/dto.types';

interface UpdateListingBody {
  listing: ListingCreateDTO;
  id: number;
  manualListingId: number;
}

export default defineEventHandler(async (event) => {
  const { listing, id, manualListingId } = await readBody<UpdateListingBody>(event, {
    strict: true,
  });

  const updatedListing = await listingsService.updateListing(
    listing,
    id,
    manualListingId,
    listing.rooms.length > 0,
    event.context.user.role,
  );
  await listingsService.updateRooms(listing.rooms, manualListingId);
  CacheUtils.updateCache().then(() => console.log('Listing and cache updated: ' + new Date()));
  return updatedListing;
});
