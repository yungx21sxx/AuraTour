import { prisma } from '#server/service/prisma.service';

interface CityPreviewNeighbor {
  id: number;
  title: string;
  score: number;
  cityPosition: number;
}

const SCORE_EPSILON = 0.001;

const roundScore = (value: number) => Number(value.toFixed(6));

const getBoundaryDelta = (score: number) => {
  return Math.max(Math.abs(score) * 0.01, 1);
};

const getSuggestedScore = (params: {
  previousScore: number | null;
  nextScore: number | null;
  currentScore: number;
}) => {
  const { previousScore, nextScore, currentScore } = params;

  if (previousScore !== null && nextScore !== null) {
    const gap = previousScore - nextScore;

    if (gap > SCORE_EPSILON) {
      return roundScore((previousScore + nextScore) / 2);
    }

    return roundScore(nextScore + SCORE_EPSILON);
  }

  if (previousScore !== null) {
    return roundScore(previousScore - getBoundaryDelta(previousScore));
  }

  if (nextScore !== null) {
    return roundScore(nextScore + getBoundaryDelta(nextScore));
  }

  return roundScore(currentScore);
};

export default defineEventHandler(async (event) => {
  const listingId = Number(getRouterParam(event, 'id'));
  const { cityPosition } = await readBody<{ cityPosition: number }>(event, { strict: true });

  if (!Number.isFinite(listingId) || listingId <= 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректный id объекта',
    });
  }

  if (!Number.isFinite(cityPosition)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Некорректная позиция в городе',
    });
  }

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
    select: {
      id: true,
      title: true,
      score: true,
      cityId: true,
    },
  });

  if (!listing?.cityId) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Объект не найден',
    });
  }

  const cityListings = await prisma.listing.findMany({
    where: {
      cityId: listing.cityId,
      id: {
        not: listing.id,
      },
    },
    orderBy: [{ score: 'desc' }, { id: 'asc' }],
    select: {
      id: true,
      title: true,
      score: true,
    },
  });

  const totalInCity = cityListings.length + 1;
  const targetCityPosition = Math.min(Math.max(Math.round(cityPosition), 1), totalInCity);

  const previousNeighbor = targetCityPosition > 1 ? cityListings[targetCityPosition - 2] : null;
  const nextNeighbor =
    targetCityPosition <= cityListings.length ? cityListings[targetCityPosition - 1] : null;

  const suggestedScore = getSuggestedScore({
    previousScore: previousNeighbor?.score ?? null,
    nextScore: nextNeighbor?.score ?? null,
    currentScore: listing.score,
  });

  const globalCount = await prisma.listing.count({
    where: {
      id: {
        not: listing.id,
      },
      score: {
        gt: suggestedScore,
      },
    },
  });

  const previewOrderedListings = [...cityListings, { ...listing, score: suggestedScore }]
    .sort((a, b) => {
      if (b.score !== a.score) {
        return b.score - a.score;
      }

      return a.id - b.id;
    })
    .map((item, index) => ({
      ...item,
      cityPosition: index + 1,
    }));

  const currentIndex = previewOrderedListings.findIndex((item) => item.id === listing.id);

  const toNeighbor = (item: (typeof previewOrderedListings)[number]): CityPreviewNeighbor => ({
    id: item.id,
    title: item.title,
    score: item.score,
    cityPosition: item.cityPosition,
  });

  return {
    targetCityPosition,
    actualCityPosition: currentIndex + 1,
    globalPosition: globalCount + 1,
    suggestedScore,
    totalInCity,
    neighborsAbove: previewOrderedListings
      .slice(Math.max(0, currentIndex - 2), currentIndex)
      .map(toNeighbor),
    neighborsBelow: previewOrderedListings
      .slice(currentIndex + 1, currentIndex + 3)
      .map(toNeighbor),
  };
});
