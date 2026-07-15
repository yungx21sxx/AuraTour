import type { SitemapUrl } from '#sitemap/types';
import { prisma } from '#server/service/prisma.service';

export default defineSitemapEventHandler(async () => {
  const [pages, listings, cities] = await Promise.all([
    prisma.seoPage.findMany(),
    CacheUtils.getCachedSearchData(),
    prisma.city.findMany({
      where: {
        seoPages: {
          none: {},
        },
        listings: {
          some: {},
        },
      },
    }),
  ]);

  return [
    ...pages.map(
      (page) =>
        ({
          loc: page.path,
          priority: page.priority as SitemapUrl['priority'],
          lastmod: page.lastModified,
          changefreq: page.changefreq as SitemapUrl['changefreq'],
        }) satisfies SitemapUrl,
    ),
    ...(listings ?? []).map(
      (listing) =>
        ({
          loc: listing.sourceType === 'ALEAN' ? `/hotel/${listing?.CID}` : `/listing/${listing.id}`,
          priority: 0.5 as const,
          lastmod: listing.createdAt,
          changefreq: 'monthly' as const,
        }) satisfies SitemapUrl,
    ),
    ...cities.map(
      (city) =>
        ({
          loc: `/search/city/${city.slug}`,
          priority: 0.8 as const,
          changefreq: 'weekly' as const,
        }) satisfies SitemapUrl,
    ),
  ];
});
