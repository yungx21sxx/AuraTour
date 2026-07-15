import type { PriceUtils } from '#shared/utils/price.utils';
import type { ManualListingDataResponse } from '#shared/types/response/listing.response';
import type { PeopleCount } from '~/modules/Listing/entities/listing/model/listing.store.types';

function sortManualRoomsByCalculatedPrice(listing: ManualListingDataResponse) {
  listing.rooms.sort((firstRoom, secondRoom) => {
    if (firstRoom.calculatedPrices && secondRoom.calculatedPrices) {
      return firstRoom.calculatedPrices.totalPrice - secondRoom.calculatedPrices.totalPrice;
    }

    if (firstRoom.calculatedPrices) {
      return -1;
    }

    if (secondRoom.calculatedPrices) {
      return 1;
    }

    return 0;
  });
}

export function applyManualListingPrices(
  listing: ManualListingDataResponse,
  checkIn: Date,
  checkOut: Date,
  peopleCount: PeopleCount,
  priceUtils: PriceUtils,
) {
  const {
    pricePeriods,
    minPrice,
    extraPlacesCount,
    extraPlacePrice,
    extraPlaceFreeAge,
    places,
    rooms,
  } = listing;

  const isHotel = rooms.length > 0;

  let freeChildrenCount = 0;
  if (extraPlaceFreeAge !== null) {
    const eligibleChildren = peopleCount.childrenAges.filter((age) => age <= extraPlaceFreeAge);
    if (eligibleChildren.length > 0) {
      freeChildrenCount = 1;
    }
  }

  const totalGuests = peopleCount.adults + peopleCount.childrenAges.length - freeChildrenCount;

  const calculateExtraPlaceCost = (basePlaces: number, extraPlaces: number | null) => {
    const maxCapacity = basePlaces + (extraPlaces || 0);
    if (totalGuests > maxCapacity) {
      return null;
    }

    const overLimit = Math.max(totalGuests - basePlaces, 0);
    if (extraPlacePrice === null) {
      return overLimit > 0 ? null : 0;
    }

    const payingChildren = peopleCount.childrenAges.filter((age) => {
      return extraPlaceFreeAge === null || age > extraPlaceFreeAge;
    }).length;

    const paidExtraCount = Math.max(
      overLimit - (peopleCount.childrenAges.length - payingChildren - freeChildrenCount),
      0,
    );

    return paidExtraCount * extraPlacePrice;
  };

  if (isHotel) {
    rooms.forEach((room) => {
      const extraCost = calculateExtraPlaceCost(room.places ?? 0, room.extraPlaces ?? 0);

      if (extraCost === null) {
        room.calculatedPrices = null;
        return;
      }

      const basePrice = priceUtils.calculateManualPrices(
        room.pricePeriods,
        room.minPrice,
        checkIn,
        checkOut,
      );

      room.calculatedPrices = basePrice
        ? {
            ...basePrice,
            totalPrice: basePrice.totalPrice + extraCost,
          }
        : null;
    });

    sortManualRoomsByCalculatedPrice(listing);
    listing.calculatedPrices = null;
    return;
  }

  const extraCost = calculateExtraPlaceCost(places ?? 0, extraPlacesCount);
  if (extraCost === null) {
    listing.calculatedPrices = null;
    return;
  }

  const basePrice = priceUtils.calculateManualPrices(pricePeriods, minPrice, checkIn, checkOut);
  listing.calculatedPrices = basePrice
    ? {
        ...basePrice,
        totalPrice: basePrice.totalPrice + extraCost,
      }
    : null;
}
