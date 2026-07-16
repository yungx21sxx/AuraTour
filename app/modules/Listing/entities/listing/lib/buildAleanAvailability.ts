import type { ReservationAbodeTable, ReservationParams } from '#server/types/alean.soap';
import type {
  AleanCalculatedPrice,
  AleanHotelDescription,
  RoomCategory,
} from '#shared/types/response/alean.response';
import { calculateNights } from '~/common/lib/listing';
import type {
  HotelOption,
  HotelServiceList,
  RoomCIDWithOffers,
} from '~/modules/Listing/entities/listing/model/listing.store.types';

export interface AleanAvailabilityState {
  hotelOptions: HotelOption[] | null;
  hotelAvailableServices: HotelServiceList;
  availableRoomsWithPrices: RoomCIDWithOffers[];
  roomCategoryList: RoomCategory[];
}

function sortRoomCategoriesByPrice(roomCategories: RoomCategory[]) {
  return roomCategories.sort((firstRoom, secondRoom) => {
    const firstPrice = firstRoom.calculatedPrices?.[0];
    const secondPrice = secondRoom.calculatedPrices?.[0];

    if (firstPrice && secondPrice) {
      return firstPrice.totalPrice - secondPrice.totalPrice;
    }

    if (firstPrice) {
      return -1;
    }

    if (secondPrice) {
      return 1;
    }

    return 0;
  });
}

export function resetAleanRoomCalculatedPrices(hotel: AleanHotelDescription | null) {
  if (!hotel?.RoomCategoryList) {
    return [];
  }

  return hotel.RoomCategoryList.map((room) => ({
    ...room,
    calculatedPrices: null,
  }));
}

export function buildAleanAvailabilityState(
  hotel: AleanHotelDescription,
  availableRooms: ReservationAbodeTable | null | undefined,
  reservationParams: ReservationParams,
): AleanAvailabilityState {
  if (!availableRooms) {
    return {
      hotelOptions: null,
      hotelAvailableServices: [],
      availableRoomsWithPrices: [],
      roomCategoryList: resetAleanRoomCalculatedPrices(hotel),
    };
  }

  const hotelOptions: HotelOption[] | null = availableRooms.HotelOptionList?.HotelOption ?? null;
  const hotelAvailableServices: HotelServiceList = availableRooms.ServiceList?.Service ?? [];

  const roomsWithOffers: RoomCIDWithOffers[] = [];

  for (const room of hotel.RoomCategoryList) {
    if (!room.RoomCategoryCID) {
      continue;
    }

    const reservationRoom = availableRooms.RoomCategoryList?.RoomCategory?.find(
      (item) => item.CID === room.RoomCategoryCID,
    );

    if (!reservationRoom) {
      continue;
    }

    const offers =
      availableRooms.OfferList?.Offer?.filter(
        (offer) => offer.RoomCategoryID === reservationRoom.RoomCategoryID,
      ) ?? [];

    const mappedOffers = offers
      .map((offer) => {
        const visit = offer.VisitList.Visit.find((item) =>
          item.Begin.startsWith(reservationParams.checkInDate),
        );

        if (!visit) {
          return null;
        }

        const packetName =
          availableRooms.PacketList?.Packet?.find((packet) => packet.PacketID === offer.PacketID)
            ?.Name ?? '';

        const placingName =
          availableRooms.RoomPlacingList?.RoomPlacing?.find(
            (placing) => placing.RoomPlacingID === offer.RoomPlacingID,
          )?.RoomPlacingName ?? '';

        const nightsCount = calculateNights(
          reservationParams.checkInDate,
          reservationParams.checkOutDate,
        );
        const totalPrice = Math.trunc(Number.parseFloat(visit.Cost));

        return {
          amount: totalPrice,
          totalPrice,
          dailyPrice: Math.trunc(totalPrice / nightsCount),
          nightsCount,
          packetName,
          placingName,
        } satisfies AleanCalculatedPrice;
      })
      .filter((offer): offer is AleanCalculatedPrice => offer !== null);

    roomsWithOffers.push({
      RoomCategoryCID: room.RoomCategoryCID,
      RoomOffers: mappedOffers,
    });
  }

  const availableRoomsWithPrices = roomsWithOffers.filter((item) => item.RoomOffers.length > 0);

  const roomCategoryList = sortRoomCategoriesByPrice(
    hotel.RoomCategoryList.map((room) => {
      const roomPrices = availableRoomsWithPrices.find(
        (item) => item.RoomCategoryCID === room.RoomCategoryCID,
      );

      if (!roomPrices) {
        return {
          ...room,
          calculatedPrices: null,
        };
      }

      return {
        ...room,
        calculatedPrices: [...roomPrices.RoomOffers].sort(
          (firstOffer, secondOffer) => firstOffer.totalPrice - secondOffer.totalPrice,
        ),
      } as RoomCategory;
    }),
  );

  return {
    hotelOptions,
    hotelAvailableServices,
    availableRoomsWithPrices,
    roomCategoryList,
  };
}
