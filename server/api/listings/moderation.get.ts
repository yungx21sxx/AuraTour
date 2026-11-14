import { getListingsForModeration } from '#server/modules/listing';

export default defineEventHandler(async (event) => {
  return getListingsForModeration();
});
