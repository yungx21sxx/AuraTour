import type {
  AleanTourCard,
  AleanTourFlight,
  AleanTourFlightLeg,
  AleanTourPackageService,
  AleanTourRoomOffer,
} from '#shared/types/dto/alean-tour-availability.dto';
import type { AleanTourPackageTable } from './package';

export interface CatalogRoomRef {
  id: number;
  roomCategoryCid: string;
  name: string;
  shortName?: string | null;
  typeName?: string | null;
}

type FlightLeg = AleanTourFlightLeg;
type TourFlight = AleanTourFlight;
type TourRoomOffer = AleanTourRoomOffer;
type TourCard = AleanTourCard;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asList(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value.filter(isRecord);
  }

  return isRecord(value) ? [value] : [];
}

function children(node: unknown, key: string): Record<string, unknown>[] {
  if (!isRecord(node)) {
    return [];
  }

  return asList(node[key]);
}

function text(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  return '';
}

function integer(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : 0;
}

function rubles(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.round(parsed) : 0;
}

function flag(value: unknown): boolean {
  return value === true || value === 'true';
}

function indexBy(items: Record<string, unknown>[], key: string) {
  const index = new Map<string, Record<string, unknown>>();

  for (const item of items) {
    const id = text(item[key]);

    if (id) {
      index.set(id, item);
    }
  }

  return index;
}

function flightLeg(
  trip: Record<string, unknown> | undefined,
  date: string,
  ports: Map<string, Record<string, unknown>>,
): FlightLeg {
  const departure = ports.get(text(trip?.DeparturePortID));
  const arrival = ports.get(text(trip?.ArrivalPortID));

  return {
    date,
    carrier: text(trip?.CarrierName),
    flightNumber: text(trip?.TripNumber),
    departureAirport: text(departure?.Name),
    arrivalAirport: text(arrival?.Name),
    departureTime: text(trip?.DepartureTime).slice(0, 5),
    arrivalTime: text(trip?.ArrivalTime).slice(0, 5),
    duration: text(trip?.TripTimeAmount).slice(0, 5),
  };
}

function serviceNames(
  trip: Record<string, unknown> | undefined,
  services: Map<string, Record<string, unknown>>,
) {
  return text(trip?.ServiceList)
    .split(/\s+/)
    .map((id) => text(services.get(id)?.Name))
    .filter(Boolean);
}

function readPacketServices(
  packet: Record<string, unknown> | undefined,
  catalog: Map<string, Record<string, unknown>>,
): AleanTourPackageService[] {
  const serviceIds = [
    ...children(packet?.ServiceList, 'Service').map((item) => text(item.ServiceID)),
    ...text(packet?.ServiceList)
      .split(/\s+/)
      .filter(Boolean),
  ].filter(Boolean);

  const uniqueIds = [...new Set(serviceIds)];

  return uniqueIds.flatMap((serviceId) => {
    const service = catalog.get(serviceId);

    if (!service) {
      return [];
    }

    return [
      {
        id: serviceId,
        name: text(service.Name),
        typeCid: text(service.ServiceTypeCID),
        typeName: text(service.ServiceTypeName),
        method: text(service.ServiceMethod),
      } satisfies AleanTourPackageService,
    ];
  });
}

function mealServicesOf(services: AleanTourPackageService[]) {
  return services.filter(
    (service) =>
      service.typeCid === 'as_food' || service.typeName.toLowerCase() === 'питание',
  );
}

/**
 * Карточка отеля из сырой SOAP-таблицы: сначала перелёты, потом номера с пакетами.
 * Номер склеивается с каталогом по RoomCategory.CID = RoomCategoryCID.
 * Visit.Cost — цена проживания выбранного номера на даты, Quantity — сколько таких свободно.
 * Делить Cost на Quantity нельзя: при большом остатке цена проживания схлопывается.
 * totalPrice = Visit.Cost + TransportationOffer.Cost. Трансфер в итог не входит.
 */
export function toTourCard(table: AleanTourPackageTable, catalogRooms: CatalogRoomRef[]): TourCard {
  const root = table;
  const tours = indexBy(children(root.TourList, 'Tour'), 'TourID');
  const rooms = indexBy(children(root.RoomCategoryList, 'RoomCategory'), 'RoomCategoryID');
  const placings = indexBy(children(root.RoomPlacingList, 'RoomPlacing'), 'RoomPlacingID');
  const packets = indexBy(children(root.PacketList, 'Packet'), 'PacketID');
  const hotelOptions = indexBy(children(root.HotelOptionList, 'HotelOption'), 'HotelOptionID');
  const trips = indexBy(children(root.TripList, 'Trip'), 'TripID');
  const ports = indexBy(children(root.PortList, 'Port'), 'PortID');
  const services = indexBy(children(root.ServiceList, 'Service'), 'ServiceID');
  const transfers = indexBy(children(root.TransferList, 'Transfer'), 'TransferID');
  const transportOffers = indexBy(
    children(root.TransportationOfferList, 'TransportationOffer'),
    'TransportationOfferID',
  );
  const transferOffers = indexBy(
    children(root.TransferOfferList, 'TransferOffer'),
    'TransferOfferID',
  );
  const placeClass = children(
    children(root.TransportTypeList, 'TransportType')[0]?.PlaceClassList,
    'PlaceClass',
  )[0];
  const catalogByCid = new Map(catalogRooms.map((room) => [room.roomCategoryCid, room]));
  const hotel = children(root.HotelList, 'Hotel')[0];
  const flights = new Map<string, TourFlight>();
  const roomOffers = new Map<string, TourRoomOffer>();
  // SOAP иногда отдаёт один и тот же Visit/Offer дважды — режем точные дубли пакетов.
  const packageKeys = new Map<string, Set<string>>();

  for (const offer of children(root.OfferList, 'Offer')) {
    const tour = tours.get(text(offer.TourID));
    const tourCid = text(tour?.CID) || null;
    const soapRoom = rooms.get(text(offer.RoomCategoryID));
    const roomCid = text(soapRoom?.CID);
    const catalogRoom = catalogByCid.get(roomCid);
    const placing = text(placings.get(text(offer.RoomPlacingID))?.RoomPlacingName);
    const packet = packets.get(text(offer.PacketID));
    const packetName = text(packet?.Name);
    const packetServices = readPacketServices(packet, services);
    const mealServices = mealServicesOf(packetServices);
    const hotelOptionSpecial = text(hotelOptions.get(text(offer.HotelOptionID))?.Special) || null;

    if (!roomCid) {
      continue;
    }

    const roomOffer = roomOffers.get(roomCid) ?? {
      roomId: catalogRoom?.id ?? null,
      roomCategoryCid: roomCid,
      name: catalogRoom?.name ?? text(soapRoom?.Name),
      shortName: catalogRoom?.shortName ?? null,
      typeName: catalogRoom?.typeName ?? (text(soapRoom?.RoomTypeName) || null),
      packages: [],
    };
    const seenPackages = packageKeys.get(roomCid) ?? new Set<string>();

    for (const visit of children(offer.VisitList, 'Visit')) {
      const transport = transportOffers.get(text(visit.TransportationOfferID));
      const flightId = text(transport?.TransportationOfferID);

      if (!transport || !flightId) {
        continue;
      }

      if (!flights.has(flightId)) {
        const outboundTrip = trips.get(text(transport.TripID));
        const inboundTrip = trips.get(text(transport.BackTripID));
        const included = [
          ...serviceNames(outboundTrip, services),
          ...serviceNames(inboundTrip, services),
        ];

        flights.set(flightId, {
          id: flightId,
          price: rubles(transport.Cost),
          placeClass: text(placeClass?.Name) || null,
          withBaggage: flag(transport.WithBaggage),
          refundable: flag(transport.Refundable),
          backWithBaggage: flag(transport.BackWithBaggage),
          backRefundable: flag(transport.BackRefundable),
          services: [...new Set(included)],
          outbound: flightLeg(outboundTrip, text(transport.TripDate), ports),
          inbound: flightLeg(inboundTrip, text(transport.BackTripDate), ports),
        });
      }

      const transferOffer = transferOffers.get(text(visit.TransferOfferID));
      const transfer = transfers.get(text(transferOffer?.TransferID));
      const stayPrice = rubles(visit.Cost);
      const flightPrice = rubles(transport.Cost);
      const transferPrice = rubles(transferOffer?.Cost);
      const checkIn = text(visit.Begin);
      const checkOut = text(visit.End);
      const packageKey = [
        tourCid ?? '',
        packetName,
        placing,
        checkIn,
        checkOut,
        flightId,
        stayPrice,
        flightPrice,
        hotelOptionSpecial ?? '',
      ].join('|');

      if (seenPackages.has(packageKey)) {
        continue;
      }

      seenPackages.add(packageKey);
      roomOffer.packages.push({
        tourCid,
        tourName: text(tour?.Name),
        packetName,
        placing,
        checkIn,
        checkOut,
        nights: integer(visit.Amount),
        available: integer(visit.Quantity),
        stayPrice,
        flightId,
        flightPrice,
        transferName: text(transfer?.Name) || null,
        transferPrice,
        transferRequired: flag(transferOffer?.OrderRequired),
        totalPrice: stayPrice + flightPrice,
        confirmRequired: flag(visit.Confirm),
        hotelOptionSpecial,
        services: packetServices,
        mealServices,
      });
    }

    packageKeys.set(roomCid, seenPackages);
    roomOffers.set(roomCid, roomOffer);
  }

  const flightList = [...flights.values()].sort((left, right) => left.price - right.price);
  const roomList = [...roomOffers.values()]
    .map((room) => ({
      ...room,
      packages: room.packages.sort((left, right) => left.totalPrice - right.totalPrice),
    }))
    .filter((room) => room.packages.length > 0)
    .sort(
      (left, right) => (left.packages[0]?.totalPrice ?? 0) - (right.packages[0]?.totalPrice ?? 0),
    );

  return {
    hotelCid: text(hotel?.CID),
    hotelName: text(hotel?.Name),
    currency: text(root.CurrencyISOCode) || 'RUB',
    flights: flightList,
    rooms: roomList,
  };
}
