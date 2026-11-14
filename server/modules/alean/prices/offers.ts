import type { ReservationAbodeTable, ReservationParams } from '#server/types/alean.soap';

interface RoomCIDWithOffers {
  roomCategoryCID: string;
  roomOffers: Array<{
    totalPrice: number;
    dailyPrice: number;
  }>;
}

export function extractRoomOffers(
  availableRooms: ReservationAbodeTable,
  roomCategories: Array<{ RoomCategoryCID: string | null }>,
  reservationParams: ReservationParams,
): RoomCIDWithOffers[] {
  const roomCIDsWithPrices: RoomCIDWithOffers[] = [];

  for (const roomCategory of roomCategories) {
    if (!roomCategory.RoomCategoryCID) {
      continue;
    }

    const roomCategoryFromTable = availableRooms.RoomCategoryList?.RoomCategory?.find(
      (room) => room.CID === roomCategory.RoomCategoryCID,
    );

    if (!roomCategoryFromTable) {
      continue;
    }

    const roomOffers =
      availableRooms.OfferList?.Offer?.filter(
        (offer) => offer.RoomCategoryID === roomCategoryFromTable.RoomCategoryID,
      ) || [];

    const allRoomOffers = roomOffers
      .map((roomOffer) => {
        const price = roomOffer.VisitList.Visit.find((visit) =>
          visit.Begin.startsWith(reservationParams.checkInDate),
        );

        if (!price) {
          return null;
        }

        const nightsCount = Math.ceil(
          (new Date(reservationParams.checkOutDate).getTime() -
            new Date(reservationParams.checkInDate).getTime()) /
            (1000 * 3600 * 24),
        );
        const totalPrice = Math.trunc(Number.parseFloat(price.Cost));

        if (!Number.isFinite(totalPrice) || nightsCount <= 0) {
          return null;
        }

        return {
          totalPrice,
          dailyPrice: Math.trunc(totalPrice / nightsCount),
        };
      })
      .filter((offer): offer is { totalPrice: number; dailyPrice: number } => offer !== null);

    if (allRoomOffers.length === 0) {
      continue;
    }

    roomCIDsWithPrices.push({
      roomCategoryCID: roomCategory.RoomCategoryCID,
      roomOffers: allRoomOffers,
    });
  }

  return roomCIDsWithPrices;
}
