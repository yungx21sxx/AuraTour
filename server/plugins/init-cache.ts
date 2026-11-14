import { prisma } from '#server/db/prisma';
import { CacheUtils } from '#server/utils/cache.utils';

export default defineNitroPlugin(async () => {
  await CacheUtils.updateCache();
});
