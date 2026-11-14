import { prisma } from '#server/db/prisma';
import { getListingsTypes } from '#server/modules/listing';

export default defineEventHandler(async (event) => {
  return getListingsTypes();
});
