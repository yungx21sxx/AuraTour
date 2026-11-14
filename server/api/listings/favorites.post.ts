import { getFavorites } from '#server/modules/listing';

export default defineEventHandler(async (event) => {
  const { listingIDs } = await readBody<{ listingIDs: number[] }>(event, { strict: true });
  return getFavorites(listingIDs);
});
