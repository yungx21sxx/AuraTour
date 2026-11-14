import type { FetchSimilarListingsDTO } from '#shared/types/dto/catalog.dto';
import { getSimilarListings } from '#server/modules/listing';

export default defineEventHandler(async (event) => {
  const { typeId, listingId } = await readBody<FetchSimilarListingsDTO>(event, {
    strict: true,
  });
  return getSimilarListings(typeId, listingId);
});
