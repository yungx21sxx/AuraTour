import type { ReservationAbodeTable, ReservationParams } from '#server/types/alean.soap';
import { calculateNights } from '#shared/utils/dates.utils';

export interface AleanMappedOffer {
  totalPrice: number;
  dailyPrice: number;
  nightsCount: number;
  packetName: string;
  placingName: string;
  packetId: string;
  roomPlacingId: string;
}

// Общий разбор SOAP-офферов для карточки номера и серверного чекаута.
// Берётся визит, чья дата начала совпадает с заездом. Дешевле — раньше.
// Ключ бронирования добавляет только сервер: страница его не выбирает.
export function mapAleanRoomOffers(
  availableRooms: ReservationAbodeTable,
  reservationParams: Pick<ReservationParams, 'checkInDate' | 'checkOutDate'>,
  roomCategoryCID: string,
): AleanMappedOffer[] {
  const roomCategoryFromReservation =
    availableRooms.RoomCategoryList?.RoomCategory?.find((room) => room.CID === roomCategoryCID) ||
    null;

  if (!roomCategoryFromReservation) {
    return [];
  }

  const roomOffers =
    availableRooms.OfferList?.Offer?.filter(
      (offer) => offer.RoomCategoryID === roomCategoryFromReservation.RoomCategoryID,
    ) || [];

  const nightsCount = calculateNights(
    reservationParams.checkInDate,
    reservationParams.checkOutDate,
  );

  return roomOffers
    .map((roomOffer) => {
      const price = roomOffer.VisitList.Visit.find((visit) =>
        visit.Begin.startsWith(reservationParams.checkInDate),
      );

      if (!price) {
        return null;
      }

      const packetName =
        availableRooms.PacketList?.Packet?.find((packet) => packet.PacketID === roomOffer.PacketID)
          ?.Name || '';
      const placingName =
        availableRooms.RoomPlacingList?.RoomPlacing?.find(
          (placing) => placing.RoomPlacingID === roomOffer.RoomPlacingID,
        )?.RoomPlacingName || '';
      const totalPrice = Math.trunc(Number.parseFloat(price.Cost));

      return {
        totalPrice,
        dailyPrice: Math.trunc(totalPrice / nightsCount),
        nightsCount,
        packetName,
        placingName,
        packetId: roomOffer.PacketID,
        roomPlacingId: roomOffer.RoomPlacingID,
      } satisfies AleanMappedOffer;
    })
    .filter((offer): offer is AleanMappedOffer => offer !== null)
    .sort((firstOffer, secondOffer) => firstOffer.totalPrice - secondOffer.totalPrice);
}
