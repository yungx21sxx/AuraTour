type DistanceListItem = {
  Distance: string;
  Name: string;
};

type TransformableListing = {
  CID: string | null;
  id: number;
  address: string;
  title: string;
  sourceType: 'ALEAN' | 'MANUAL';
  seaDistance: number | null;
  minPrice: number | null;
  city: {
    name: string;
  };
  reviews?: Array<{
    rating: number;
  }>;
  manualListingData?: {
    places?: number | null;
    area?: number | null;
    roomCount?: number | null;
    rooms?: unknown[];
    photos?: Array<{
      position: number | null;
      urlMin: string;
    }>;
  } | null;
  aleanListingData?: {
    HotelName?: string | null;
    HotelImageList?: Array<{
      Index: number | null;
      Url: string;
    }>;
    DistanceList?: DistanceListItem[];
  } | null;
};

function getSeaDistanceString(
  manualSeaDistane: null | number,
  distanceList: DistanceListItem[] | null,
) {
  if (manualSeaDistane) {
    return `${manualSeaDistane} м до моря`;
  }
  if (distanceList) {
    const seaItem = distanceList.find((i) => i.Name.toLowerCase().includes('мор'));
    if (seaItem) {
      return `${seaItem.Distance} м до моря`;
    }
  }
  return '';
}

export function sortPhotosByPosition<T extends { position: number | null }>(photos: T[] = []): T[] {
  return [...photos].sort((left, right) => (left.position ?? 0) - (right.position ?? 0));
}

export function serializeDate(value: Date | string | number): string {
  return (value instanceof Date ? value : new Date(value)).toISOString();
}

export function mapDistanceList(
  distanceList?: DistanceListItem[] | null,
): DistanceListItem[] | null {
  return (
    distanceList?.map((item) => ({
      Distance: item.Distance,
      Name: item.Name,
    })) ?? null
  );
}

export function getAleanInfrastructureNames(value: unknown): string[] | null {
  if (!Array.isArray(value)) {
    return null;
  }

  const names = value.flatMap((item) => {
    if (
      typeof item === 'object' &&
      item !== null &&
      'Name' in item &&
      typeof item.Name === 'string'
    ) {
      return [item.Name];
    }

    return [];
  });

  return names.length > 0 ? names : null;
}

export function transformResponse(listing: TransformableListing, photoLimit: number = 1) {
  const isAlean = !!listing.aleanListingData;
  const isHotel =
    listing.sourceType === 'ALEAN' || (listing.manualListingData?.rooms?.length ?? 0) > 0;
  const photos = isAlean
    ? (listing.aleanListingData?.HotelImageList || [])
        .sort((a, b) => (a.Index ?? 0) - (b.Index ?? 0))
        .map((img) => img.Url)
        .slice(0, photoLimit)
    : sortPhotosByPosition(listing.manualListingData?.photos)
        .map((photo) => photo.urlMin)
        .slice(0, photoLimit);
  const distanceList = mapDistanceList(listing.aleanListingData?.DistanceList);

  const reviewCount = listing.reviews?.length || 0;
  const averageRating = listing.reviews?.length
    ? listing.reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / listing.reviews.length
    : 0;
  return {
    CID: listing.CID ?? null,
    id: listing.id,
    address: listing.address,
    city: listing.city.name, // Предполагаем, что city имеет поле name
    photos,
    reviewCount,
    averageRating,
    isHotel,
    places: listing.manualListingData?.places ?? null,
    area: listing.manualListingData?.area ?? null,
    title: listing.title,
    sourceType: isAlean ? 'ALEAN' : 'MANUAL',
    seaDistance: getSeaDistanceString(listing.seaDistance, distanceList),
    minPrice: listing.minPrice ?? 0,
    calculatedPrices: null, // Здесь должна быть логика расчета
    roomCount: listing.manualListingData?.roomCount ?? null,
  };
}
