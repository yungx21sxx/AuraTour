import type { Prisma } from '~~/prisma/generated/client';

import { prisma } from '#server/service/prisma.service';
import { CacheUtils } from '#server/utils/cache.utils';
import type {
  ListingPositionNeighbor,
  ListingPositionResponse,
} from '#shared/types/response/listing-position.response';

interface RankedListing {
  id: number;
  score: number;
  title: string;
}

interface ScoreUpdate {
  id: number;
  score: number;
}

interface PositionPlan {
  response: ListingPositionResponse;
  scoreUpdates: ScoreUpdate[];
}

const catalogOrder: Prisma.ListingOrderByWithRelationInput[] = [{ score: 'desc' }, { id: 'asc' }];

function validatePosition(position: number, totalListings: number) {
  if (!Number.isInteger(position) || position < 1 || position > totalListings) {
    throw createError({
      statusCode: 400,
      statusMessage: `Позиция должна быть целым числом от 1 до ${totalListings}`,
    });
  }
}

function mapNeighbor(listing: RankedListing, position: number): ListingPositionNeighbor {
  return {
    id: listing.id,
    position,
    title: listing.title,
  };
}

function buildPositionPlan(
  listings: RankedListing[],
  listingId: number,
  position: number,
): PositionPlan {
  validatePosition(position, listings.length);

  const listing = listings.find((item) => item.id === listingId);
  if (!listing) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Опубликованный объект не найден',
    });
  }

  const insertionIndex = position - 1;
  const orderedListings = listings.filter((item) => item.id !== listingId);
  orderedListings.splice(insertionIndex, 0, listing);

  const above = orderedListings
    .slice(Math.max(0, insertionIndex - 2), insertionIndex)
    .map((item, index, items) => mapNeighbor(item, position - items.length + index));
  const below = orderedListings
    .slice(insertionIndex + 1, insertionIndex + 3)
    .map((item, index) => mapNeighbor(item, position + index + 1));

  const immediateAbove = orderedListings[insertionIndex - 1];
  const immediateBelow = orderedListings[insertionIndex + 1];
  let targetScore = listing.score;
  let scoreUpdates: ScoreUpdate[] = [];

  if (!immediateAbove && immediateBelow) {
    targetScore = immediateBelow.score + 1;
    scoreUpdates = [{ id: listingId, score: targetScore }];
  } else if (immediateAbove && !immediateBelow) {
    targetScore = immediateAbove.score - 1;
    scoreUpdates = [{ id: listingId, score: targetScore }];
  } else if (immediateAbove && immediateBelow && immediateAbove.score !== immediateBelow.score) {
    targetScore = (immediateAbove.score + immediateBelow.score) / 2;
    scoreUpdates = [{ id: listingId, score: targetScore }];
  } else if (immediateAbove && immediateBelow) {
    const tiedScore = immediateAbove.score;
    let groupStart = insertionIndex;
    let groupEnd = insertionIndex;

    while (groupStart > 0 && orderedListings[groupStart - 1]?.score === tiedScore) {
      groupStart -= 1;
    }
    while (
      groupEnd < orderedListings.length - 1 &&
      orderedListings[groupEnd + 1]?.score === tiedScore
    ) {
      groupEnd += 1;
    }

    const upperBound = orderedListings[groupStart - 1]?.score ?? tiedScore + 1;
    const lowerBound = orderedListings[groupEnd + 1]?.score ?? tiedScore - 1;
    const tiedListings = orderedListings.slice(groupStart, groupEnd + 1);
    const scoreStep = (upperBound - lowerBound) / (tiedListings.length + 1);

    scoreUpdates = tiedListings.map((item, index) => ({
      id: item.id,
      score: upperBound - scoreStep * (index + 1),
    }));
    targetScore = scoreUpdates.find((item) => item.id === listingId)?.score ?? listing.score;
  }

  return {
    response: {
      position,
      totalListings: listings.length,
      score: targetScore,
      neighbors: {
        above,
        below,
      },
    },
    scoreUpdates,
  };
}

async function getPublishedListings(): Promise<RankedListing[]> {
  return prisma.listing.findMany({
    where: { validated: true },
    orderBy: catalogOrder,
    select: {
      id: true,
      score: true,
      title: true,
    },
  });
}

export async function previewListingPosition(
  listingId: number,
  requestedPosition?: number,
): Promise<ListingPositionResponse> {
  const listings = await getPublishedListings();
  const currentIndex = listings.findIndex((listing) => listing.id === listingId);

  if (currentIndex === -1) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Опубликованный объект не найден',
    });
  }

  return buildPositionPlan(listings, listingId, requestedPosition ?? currentIndex + 1).response;
}

export async function updateListingPosition(
  listingId: number,
  position: number,
): Promise<ListingPositionResponse> {
  const response = await prisma.$transaction(async (transaction) => {
    const listings = await transaction.listing.findMany({
      where: { validated: true },
      orderBy: catalogOrder,
      select: {
        id: true,
        score: true,
        title: true,
      },
    });
    const plan = buildPositionPlan(listings, listingId, position);

    await Promise.all(
      plan.scoreUpdates.map((item) =>
        transaction.listing.update({
          where: { id: item.id },
          data: {
            score: item.score,
            ...(item.id === listingId ? { fixScore: true } : {}),
          },
        }),
      ),
    );

    if (!plan.scoreUpdates.some((item) => item.id === listingId)) {
      await transaction.listing.update({
        where: { id: listingId },
        data: { fixScore: true },
      });
    }

    return plan.response;
  });

  await CacheUtils.updateCache();
  return response;
}
