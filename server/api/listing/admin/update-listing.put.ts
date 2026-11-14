import { updateListing, updateRooms } from '#server/modules/listing';
import { CacheUtils } from '#server/utils/cache.utils';
import type { ListingCreateDTO } from '#shared/types/dto/listing-create.dto';

interface UpdateListingBody {
  listing: ListingCreateDTO;
  id: number;
  manualListingId: number;
}

export default defineEventHandler(async (event) => {
  const { listing, id, manualListingId } = await readBody<UpdateListingBody>(event, {
    strict: true,
  });

  const updatedListing = await updateListing(
    listing,
    id,
    manualListingId,
    listing.rooms.length > 0,
    event.context.user.role,
  );
  await updateRooms(listing.rooms, manualListingId);
  CacheUtils.updateCache().then(() => console.log('Listing and cache updated: ' + new Date()));
  return updatedListing;
});
