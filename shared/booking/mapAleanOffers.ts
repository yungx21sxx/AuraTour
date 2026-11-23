import type { ReservationAbodeTable, ReservationParams } from '#server/types/alean.soap';
import { calculateNights } from '#shared/utils/dates.utils';

export interface AleanOfferService {
  id: string;
  name: string;
  typeCid: string;
  typeName: string;
  method: string;
}

export interface AleanMappedOffer {
  totalPrice: number;
  dailyPrice: number;
  nightsCount: number;
  packetName: string;
  placingName: string;
  packetId: string;
  roomPlacingId: string;
  available: number | null;
  confirmRequired: boolean;
  hotelOptionSpecial: string | null;
  services: AleanOfferService[];
  mealServices: AleanOfferService[];
}

// Общий разбор SOAP-офферов для карточки номера и серверного чекаута.
// Берётся визит, чья дата начала совпадает с заездом. Дешевле — раньше.
// Ключ бронирования добавляет только сервер: страница его не выбирает.
function readXmlText(value: unknown): string {
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (Array.isArray(value)) {
    return value.map(readXmlText).find((item) => item.length > 0) ?? '';
  }
  if (value && typeof value === 'object' && '#text' in value) {
    return readXmlText((value as { '#text': unknown })['#text']);
  }
  return '';
}

function asArray<T>(value: T | T[] | null | undefined): T[] {
  if (!value) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
}

function isTruthyFlag(value: unknown) {
  const text = readXmlText(value).toLowerCase();

  return text === 'true' || text === '1' || text === 'yes';
}

function readPacket(
  availableRooms: ReservationAbodeTable,
  packetId: string,
) {
  const packets = availableRooms.PacketList?.Packet ?? [];

  return packets.find((item) => String(item.PacketID) === String(packetId));
}

function readPacketName(availableRooms: ReservationAbodeTable, packetId: string): string {
  const packet = readPacket(availableRooms, packetId) as
    | ((NonNullable<ReturnType<typeof readPacket>>) & {
        PacketName?: unknown;
        AbodePacketName?: unknown;
      })
    | undefined;

  return (
    readXmlText(packet?.Name) ||
    readXmlText(packet?.PacketName) ||
    readXmlText(packet?.AbodePacketName)
  );
}

function readPacketServices(
  availableRooms: ReservationAbodeTable,
  packetId: string,
): AleanOfferService[] {
  const packet = readPacket(availableRooms, packetId);
  const catalog = new Map(
    asArray(availableRooms.ServiceList?.Service).map((service) => [
      String(service.ServiceID),
      service,
    ]),
  );
  const serviceIds = asArray(packet?.ServiceList?.Service)
    .map((item) => readXmlText(item.ServiceID))
    .filter(Boolean);

  return serviceIds.flatMap((serviceId) => {
    const service = catalog.get(serviceId);

    if (!service) {
      return [];
    }

    return [
      {
        id: serviceId,
        name: readXmlText(service.Name),
        typeCid: readXmlText(service.ServiceTypeCID),
        typeName: readXmlText(service.ServiceTypeName),
        method: readXmlText(service.ServiceMethod),
      } satisfies AleanOfferService,
    ];
  });
}

function readHotelOptionSpecial(
  availableRooms: ReservationAbodeTable,
  hotelOptionId: string,
): string | null {
  const option = asArray(availableRooms.HotelOptionList?.HotelOption).find(
    (item) => String(item.HotelOptionID) === String(hotelOptionId),
  );
  const special = readXmlText(option?.Special);

  return special || null;
}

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

      const packetName = readPacketName(availableRooms, roomOffer.PacketID);
      const placingName =
        availableRooms.RoomPlacingList?.RoomPlacing?.find(
          (placing) => placing.RoomPlacingID === roomOffer.RoomPlacingID,
        )?.RoomPlacingName || '';
      const totalPrice = Math.trunc(Number.parseFloat(price.Cost));
      const availableRaw = Number.parseInt(readXmlText(price.Quantity), 10);
      const services = readPacketServices(availableRooms, roomOffer.PacketID);
      const mealServices = services.filter(
        (service) =>
          service.typeCid === 'as_food' || service.typeName.toLowerCase() === 'питание',
      );

      return {
        totalPrice,
        dailyPrice: nightsCount > 0 ? Math.trunc(totalPrice / nightsCount) : totalPrice,
        nightsCount,
        packetName,
        placingName,
        packetId: roomOffer.PacketID,
        roomPlacingId: roomOffer.RoomPlacingID,
        available: Number.isFinite(availableRaw) ? availableRaw : null,
        confirmRequired: isTruthyFlag(price.Confirm),
        hotelOptionSpecial: readHotelOptionSpecial(availableRooms, roomOffer.HotelOptionID),
        services,
        mealServices,
      } satisfies AleanMappedOffer;
    })
    .filter((offer): offer is AleanMappedOffer => offer !== null)
    .sort((firstOffer, secondOffer) => firstOffer.totalPrice - secondOffer.totalPrice);
}
