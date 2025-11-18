import { prisma } from '#server/service/prisma.service';
import { CacheUtils } from '#server/utils/cache.utils';

export default defineNitroPlugin(async () => {
  await CacheUtils.updateCache();
});
