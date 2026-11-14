export interface ExtraPlaceOptions {
  extraPlaceFreeAge: number | null;
  extraPlacePrice: number | null;
}

export interface ExtraPlaceGuests {
  adults: number;
  childrenAges: number[];
}

// Общее правило вместимости для карточки и серверного расчёта брони.
// null — гости не помещаются. 0 — помещаются, доплата не нужна.
// Бесплатным может быть только один ребёнок не старше extraPlaceFreeAge.
export function calculateExtraPlaceCost(
  options: ExtraPlaceOptions,
  guests: ExtraPlaceGuests,
  basePlaces: number,
  extraPlaces: number | null,
) {
  let freeChildrenCount = 0;
  const extraPlaceFreeAge = options.extraPlaceFreeAge;

  if (extraPlaceFreeAge !== null) {
    const eligibleChildren = guests.childrenAges.filter((age) => age <= extraPlaceFreeAge);
    if (eligibleChildren.length > 0) {
      freeChildrenCount = 1;
    }
  }

  const totalGuests = guests.adults + guests.childrenAges.length - freeChildrenCount;
  const maxCapacity = basePlaces + (extraPlaces || 0);

  if (totalGuests > maxCapacity) {
    return null;
  }

  const overLimit = Math.max(totalGuests - basePlaces, 0);

  if (options.extraPlacePrice === null) {
    return overLimit > 0 ? null : 0;
  }

  const payingChildren = guests.childrenAges.filter((age) => {
    return extraPlaceFreeAge === null || age > extraPlaceFreeAge;
  }).length;

  const paidExtraCount = Math.max(
    overLimit - (guests.childrenAges.length - payingChildren - freeChildrenCount),
    0,
  );

  return paidExtraCount * options.extraPlacePrice;
}
