import { differenceInDays } from 'date-fns';

import { prisma } from '#server/service/prisma.service';

interface DistanceItem {
  Name: string;
  Distance: string;
}

export interface UpdateListingScoresSummary {
  totalListings: number;
  updatedListings: number;
  skippedListings: number;
}

function calculateFreshnessBonus(
  createdAt: Date,
  minPrice: number,
  type: 'ALEAN' | 'MANUAL',
  distanceList?: DistanceItem[],
): number {
  const now = new Date();
  const daysOld = Math.abs(differenceInDays(now, createdAt));

  if (type !== 'ALEAN') {
    return Math.round(1500 * Math.pow(0.95, daysOld));
  }

  if (distanceList && distanceList.length > 0) {
    const seaItem = distanceList.find((item) => item.Name.toLowerCase().includes('мор'));

    if (seaItem) {
      const distanceMatch = seaItem.Distance.match(/(\d+)/);

      if (distanceMatch?.[1]) {
        const seaDistance = Number.parseInt(distanceMatch[1], 10);
        const minDistance = 0;
        const maxDistance = 1000;
        const t = Math.min(
          1,
          Math.max(0, (seaDistance - minDistance) / (maxDistance - minDistance)),
        );
        const rating = 1500 - t * (1500 - 700);

        return Math.round(rating);
      }
    }
  }

  if (minPrice < 3700) {
    return 900;
  }

  const min = 3700;
  const max = 20_000;
  const t = Math.min(1, Math.max(0, (minPrice - min) / (max - min)));
  const rating = 1500 - t * (1500 - 700);

  return Math.round(rating);
}

export async function updateListingScores(): Promise<UpdateListingScoresSummary> {
  console.log('[scores] Начинаем пересчет рейтингов объектов');

  const listings = await prisma.listing.findMany({
    include: {
      statistics: true,
      aleanListingData: {
        include: {
          DistanceList: true,
        },
      },
      _count: {
        select: {
          bookings: true,
          reviews: true,
        },
      },
    },
  });

  let updatedListings = 0;
  let skippedListings = 0;

  for (const listing of listings) {
    if (listing.fixScore) {
      skippedListings += 1;
      continue;
    }

    const distanceList =
      listing.sourceType === 'ALEAN' && listing.aleanListingData
        ? listing.aleanListingData.DistanceList
        : undefined;

    const freshnessBonus = calculateFreshnessBonus(
      listing.createdAt,
      listing.minPrice || 0,
      listing.sourceType,
      distanceList,
    );

    let totalViews = 0;

    for (const stat of listing.statistics) {
      totalViews += stat.views;
    }

    const score = freshnessBonus + listing._count.bookings * 200 + totalViews;

    await prisma.listing.update({
      where: { id: listing.id },
      data: { score },
    });

    updatedListings += 1;
  }

  const summary: UpdateListingScoresSummary = {
    totalListings: listings.length,
    updatedListings,
    skippedListings,
  };

  console.log(
    `[scores] Пересчет рейтингов завершен: updated=${summary.updatedListings}, skipped=${summary.skippedListings}, total=${summary.totalListings}`,
  );

  return summary;
}
