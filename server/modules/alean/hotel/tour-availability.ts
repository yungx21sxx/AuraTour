import { parseLocalDate } from '#shared/booking/stayQuery';
import type {
  AleanRoomFlightsRequest,
  AleanRoomFlightsResponse,
  AleanTourAvailabilityRequest,
  AleanTourAvailabilityResponse,
} from '#shared/types/dto/alean-tour-availability.dto';
import { prisma } from '#server/db/prisma';

import { toTourCard, type CatalogRoomRef } from './card';
import type { AleanTourPackageTable } from './package';
import { parseTourPackageTable } from './rooms';
import { parseLinePackageFlights, readRoomReservationLine } from './transport';
import { createNewAleanSession, getAuthorizedAleanService } from '../session';
import { AleanService } from '../soap';

const COUNTRY_CID = 'abhaziya';

function nightsBetween(checkIn: Date, checkOut: Date): number {
  const start = Date.UTC(checkIn.getFullYear(), checkIn.getMonth(), checkIn.getDate());
  const end = Date.UTC(checkOut.getFullYear(), checkOut.getMonth(), checkOut.getDate());

  return Math.round((end - start) / 86_400_000);
}

function formatSoapDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

function hasStatusCode(error: unknown): error is { statusCode: number } {
  return Boolean(error && typeof error === 'object' && 'statusCode' in error);
}

async function resolveDepartCity(departCityCid: string) {
  const departCity = await prisma.aleanDepartCity.findUnique({
    where: { cid: departCityCid },
    include: {
      countries: {
        where: { direction: 'TO', countryCid: COUNTRY_CID },
        select: { id: true },
      },
    },
  });

  if (!departCity || departCity.countries.length === 0) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Город вылета не летает в Абхазию',
    });
  }

  return departCity;
}

async function loadCatalogRooms(hotelCid: string): Promise<CatalogRoomRef[]> {
  const rooms = await prisma.roomCategory.findMany({
    where: { hotelCID: hotelCid },
    select: {
      id: true,
      RoomCategoryCID: true,
      RoomCategoryName: true,
      RoomCategoryShortName: true,
      RoomTypeName: true,
    },
  });

  return rooms.flatMap((room) => {
    if (!room.RoomCategoryCID) {
      return [];
    }

    return [
      {
        id: room.id,
        roomCategoryCid: room.RoomCategoryCID,
        name: room.RoomCategoryName ?? room.RoomCategoryShortName,
        shortName: room.RoomCategoryShortName,
        typeName: room.RoomTypeName,
      },
    ];
  });
}

interface ResolvedTourAvailability {
  hotelCid: string;
  checkInDay: string;
  nights: number;
  adults: number;
  touristAges: number[];
  departCityCid: string;
  departCityName: string;
}

async function resolveTourAvailability(
  params: AleanTourAvailabilityRequest,
): Promise<ResolvedTourAvailability> {
  const hotelCid = params.hotelCID.trim();
  const checkIn = parseLocalDate(params.checkInDate);
  const checkOut = parseLocalDate(params.checkOutDate);

  if (!hotelCid) {
    throw createError({ statusCode: 400, statusMessage: 'Не указан отель' });
  }

  if (!checkIn || !checkOut) {
    throw createError({ statusCode: 400, statusMessage: 'Укажите даты заезда и выезда' });
  }

  const nights = nightsBetween(checkIn, checkOut);

  if (nights < 1) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Дата заезда должна быть раньше даты выезда',
    });
  }

  const childrenAges = params.childrenAges ?? [];

  if (
    !Number.isInteger(params.adults) ||
    params.adults < 1 ||
    childrenAges.some((age) => !Number.isInteger(age) || age < 0)
  ) {
    throw createError({ statusCode: 400, statusMessage: 'Некорректный состав гостей' });
  }

  const departCity = await resolveDepartCity(params.departCityCid.trim());

  return {
    hotelCid,
    checkInDay: formatSoapDate(checkIn),
    nights,
    adults: params.adults,
    touristAges: [...childrenAges, ...Array(params.adults).fill(-1)],
    departCityCid: departCity.cid,
    departCityName: departCity.name,
  };
}

async function loadTourCard(
  aleanService: AleanService,
  sessionId: string,
  search: ResolvedTourAvailability,
  signal?: AbortSignal,
) {
  const [soapXml, catalogRooms] = await Promise.all([
    aleanService.getTourPackageReservationTable(
      {
        sessionId,
        hotelCid: search.hotelCid,
        departureTownCid: search.departCityCid,
        beginDateFrom: search.checkInDay,
        beginDateTill: search.checkInDay,
        durationFrom: search.nights,
        durationTill: search.nights,
        touristAges: search.touristAges,
      },
      signal,
    ),
    loadCatalogRooms(search.hotelCid),
  ]);
  const table = parseTourPackageTable(soapXml) as AleanTourPackageTable;
  const card = toTourCard(table, catalogRooms);

  return {
    table,
    sessionId,
    aleanService,
    response: {
      ...card,
      departCityCid: search.departCityCid,
      departCityName: search.departCityName,
    } satisfies AleanTourAvailabilityResponse,
  };
}

export async function getAleanTourAvailabilityWithRetry(
  params: AleanTourAvailabilityRequest,
  signal?: AbortSignal,
): Promise<AleanTourAvailabilityResponse> {
  const search = await resolveTourAvailability(params);
  const { aleanService, sessionId } = await getAuthorizedAleanService(signal);

  try {
    return (await loadTourCard(aleanService, sessionId, search, signal)).response;
  } catch (error) {
    if (hasStatusCode(error)) {
      throw error;
    }

    console.error('Ошибка при получении тура:', error);

    const newSessionId = await createNewAleanSession(signal);
    const retryService = new AleanService(newSessionId);

    try {
      return (await loadTourCard(retryService, newSessionId, search, signal)).response;
    } catch (retryError) {
      if (hasStatusCode(retryError)) {
        throw retryError;
      }

      console.error('Повторная попытка получения тура завершилась ошибкой:', retryError);
      throw createError({
        statusCode: 502,
        statusMessage: 'Не удалось получить тур Алеан',
      });
    }
  }
}

function roomFlightResponse(
  card: AleanTourAvailabilityResponse,
  roomCategoryCid: string,
  tourCid?: string | null,
): AleanRoomFlightsResponse {
  const flights = new Map(card.flights.map((flight) => [flight.id, flight]));
  const room = card.rooms.find((item) => item.roomCategoryCid === roomCategoryCid);
  const packages = (room?.packages ?? []).filter(
    (tourPackage) => !tourCid || tourPackage.tourCid === tourCid,
  );
  const stayPackages = packages.length > 0 ? packages : (room?.packages ?? []);
  const tourName = stayPackages.find((tourPackage) => tourPackage.tourName)?.tourName ?? null;

  return {
    hotelCid: card.hotelCid,
    hotelName: card.hotelName,
    currency: card.currency,
    departCityCid: card.departCityCid,
    departCityName: card.departCityName,
    roomCategoryCid,
    roomName: room?.name ?? '',
    tourCid: tourCid || stayPackages[0]?.tourCid || null,
    tourName,
    searchToken: null,
    abodeLine: null,
    flights: stayPackages.map((tourPackage) => ({
      ...tourPackage,
      priceKnown: true,
      flight: flights.get(tourPackage.flightId) ?? null,
      searchToken: null,
      abodeLine: null,
      transportationLine: null,
    })),
  };
}

function uniqueFlights<T extends { flight: { id: string; price: number } }>(flights: T[]) {
  const seen = new Set<string>();
  const unique: T[] = [];

  for (const flight of flights) {
    if (seen.has(flight.flight.id)) {
      continue;
    }

    seen.add(flight.flight.id);
    unique.push(flight);
  }

  return unique.sort((left, right) => left.flight.price - right.flight.price);
}

async function loadRoomFlights(
  aleanService: AleanService,
  sessionId: string,
  search: ResolvedTourAvailability,
  roomCategoryCid: string,
  tourCid: string | null,
  signal?: AbortSignal,
) {
  const loaded = await loadTourCard(aleanService, sessionId, search, signal);
  const response = roomFlightResponse(loaded.response, roomCategoryCid, tourCid);
  const stay =
    response.flights.find((tourPackage) => !tourCid || tourPackage.tourCid === tourCid) ??
    response.flights[0];
  const reservation = readRoomReservationLine(
    loaded.table as unknown as Record<string, unknown>,
    roomCategoryCid,
    search.checkInDay,
    {
      tourCid,
      packetName: stay?.packetName ?? '',
      placing: stay?.placing ?? '',
    },
  );

  if (!stay || !reservation?.line) {
    return response;
  }

  response.searchToken = reservation.searchToken || null;
  response.abodeLine = reservation.line;

  const partySize = Math.max(1, search.touristAges.length);
  const baggageModes = [...new Set([-1, 1, partySize])];
  const lineXmls = await Promise.all(
    baggageModes.map((baggagePlaces) =>
      aleanService.getAbodeReservationLineTourPackage(
        {
          sessionId: loaded.sessionId,
          reservationLine: reservation.line,
          searchToken: reservation.searchToken,
          beginDateFrom: search.checkInDay,
          beginDateTill: search.checkInDay,
          durationFrom: search.nights,
          durationTill: search.nights,
          departureTownCid: search.departCityCid,
          baggagePlaces,
        },
        signal,
      ),
    ),
  );
  const pricedFlights = uniqueFlights(
    lineXmls.flatMap((lineXml, index) => parseLinePackageFlights(lineXml, baggageModes[index])),
  );

  if (pricedFlights.length === 0) {
    return response;
  }

  response.flights = pricedFlights.map((item) => ({
    ...stay,
    flightId: item.flight.id,
    flightPrice: item.flightPrice,
    totalPrice: stay.stayPrice + item.flightPrice,
    priceKnown: true,
    flight: item.flight,
    transfers: item.transfers,
    transferName: item.transfers[0]?.name ?? null,
    transferPrice: item.transfers[0]?.price ?? 0,
    transferRequired: item.transfers.some((transfer) => transfer.required),
    searchToken: reservation.searchToken || null,
    abodeLine: reservation.line,
    transportationLine: item.transportationLine || null,
  }));

  return response;
}

export async function getAleanRoomFlightsWithRetry(
  params: AleanRoomFlightsRequest,
  signal?: AbortSignal,
): Promise<AleanRoomFlightsResponse> {
  const search = await resolveTourAvailability(params);
  const roomCategoryCid = params.roomCategoryCid.trim();
  const tourCid = params.tourCid?.trim() || null;
  const { aleanService, sessionId } = await getAuthorizedAleanService(signal);

  try {
    return await loadRoomFlights(aleanService, sessionId, search, roomCategoryCid, tourCid, signal);
  } catch (error) {
    if (hasStatusCode(error)) {
      throw error;
    }

    console.error('Ошибка при получении рейсов номера:', error);
    const newSessionId = await createNewAleanSession(signal);
    const retryService = new AleanService(newSessionId);

    try {
      return await loadRoomFlights(
        retryService,
        newSessionId,
        search,
        roomCategoryCid,
        tourCid,
        signal,
      );
    } catch (retryError) {
      if (hasStatusCode(retryError)) {
        throw retryError;
      }

      console.error('Повторная попытка получения рейсов номера завершилась ошибкой:', retryError);
      throw createError({
        statusCode: 502,
        statusMessage: 'Не удалось получить перелёты Алеан',
      });
    }
  }
}
