import type { FetchSimilarListingsDTO } from '#shared/types/dto/catalog.dto';
import ListingsService from '#server/service/listings.service';

export default defineEventHandler(async (event) => {
  const { typeId, listingId } = await readBody<FetchSimilarListingsDTO>(event, {
    strict: true,
  });
  return ListingsService.getSimilarListings(typeId, listingId);
});
