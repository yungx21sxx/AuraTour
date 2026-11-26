import type {
  AleanRoomFlightOption,
  AleanRoomFlightsRequest,
  AleanRoomFlightsResponse,
} from '#shared/types/dto/alean-tour-availability.dto';
import type {
  AleanTourFlightListItem,
  AleanTourFlightsFaresResponse,
  AleanTourFlightsListResponse,
  TourFlightFilterOptions,
  TourFlightFilters,
} from '#shared/types/dto/alean-tour-flights.dto';
import { createDefaultTourFlightFilters } from '#shared/types/dto/alean-tour-flights.dto';
import {
  compareTourFlightSort,
  expandAleanFareFlights,
  flightItineraryKey,
  flightPackageKey,
  matchesTourFlightFilters,
} from '#shared/utils/tourFlightFilters';

import { getAleanRoomFlightsWithRetry } from './tour-availability';

const PAGE_SIZE = 10;
const CACHE_TTL_MS = 2 * 60 * 60 * 1000;
const CACHE_STORAGE = 'alean-room-flights';

const pendingLoads = new Map<string, Promise<AleanRoomFlightsResponse>>();

interface FlightCacheRecord {
  storedAt: number;
  payload: AleanRoomFlightsResponse;
}

function cacheKey(params: AleanRoomFlightsRequest) {
  const ages = [...params.childrenAges].sort((left, right) => left - right);

  return [
    'v2',
    params.hotelCID.trim(),
    params.roomCategoryCid.trim(),
    params.departCityCid.trim(),
    params.checkInDate.trim(),
    params.checkOutDate.trim(),
    `a${params.adults}`,
    `k${ages.join('-')}`,
    params.tourCid?.trim() || 'any',
  ].join('__');
}

function isCacheRecord(value: unknown): value is FlightCacheRecord {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as FlightCacheRecord;

  return (
    typeof record.storedAt === 'number' &&
    typeof record.payload === 'object' &&
    record.payload !== null &&
    Array.isArray(record.payload.flights)
  );
}

async function readFreshCache(key: string): Promise<AleanRoomFlightsResponse | null> {
  const stored = await useStorage(CACHE_STORAGE).getItem<unknown>(key);

  if (!isCacheRecord(stored)) {
    return null;
  }

  if (Date.now() - stored.storedAt > CACHE_TTL_MS) {
    return null;
  }

  return stored.payload;
}

async function loadCachedFlights(params: AleanRoomFlightsRequest): Promise<AleanRoomFlightsResponse> {
  const key = cacheKey(params);
  const cached = await readFreshCache(key);

  if (cached) {
    return cached;
  }

  const pending = pendingLoads.get(key);

  if (pending) {
    return pending;
  }

  const load = getAleanRoomFlightsWithRetry(params)
    .then(async (payload) => {
      const record: FlightCacheRecord = { storedAt: Date.now(), payload };
      await useStorage(CACHE_STORAGE).setItem(key, record);
      return payload;
    })
    .finally(() => {
      pendingLoads.delete(key);
    });

  pendingLoads.set(key, load);

  return load;
}

/** После отправки заявки в ЛК — выкидываем кэш поиска, чтобы места/тарифы не врали. */
export async function invalidateAleanRoomFlightsCache(params: AleanRoomFlightsRequest) {
  const key = cacheKey(params);
  pendingLoads.delete(key);
  await useStorage(CACHE_STORAGE).removeItem(key);
}

/** Удаляет кэш рейсов старше TTL (и битые ключи без storedAt). */
export async function purgeExpiredAleanRoomFlightsCache() {
  const storage = useStorage(CACHE_STORAGE);
  const keys = await storage.getKeys();
  const now = Date.now();

  for (const key of keys) {
    const stored = await storage.getItem<unknown>(key);

    if (!isCacheRecord(stored) || now - stored.storedAt > CACHE_TTL_MS) {
      await storage.removeItem(key);
    }
  }
}

function toListItem(tourPackage: AleanRoomFlightOption): AleanTourFlightListItem | null {
  const itineraryKey = flightItineraryKey(tourPackage.flight);

  if (!itineraryKey) {
    return null;
  }

  return {
    itineraryKey,
    packageKey: flightPackageKey(tourPackage.flightId, tourPackage.totalPrice, tourPackage.flight),
    nights: tourPackage.nights,
    totalPrice: tourPackage.totalPrice,
    priceKnown: tourPackage.priceKnown !== false,
    stayPrice: tourPackage.stayPrice,
    flightPrice: tourPackage.flightPrice,
    checkIn: tourPackage.checkIn,
    checkOut: tourPackage.checkOut,
    tourCid: tourPackage.tourCid,
    tourName: tourPackage.tourName,
    packetName: tourPackage.packetName,
    placing: tourPackage.placing,
    flightId: tourPackage.flightId,
    flight: tourPackage.flight,
  };
}

function sortedUnique(values: Set<string>) {
  return [...values].sort((left, right) => left.localeCompare(right, 'ru'));
}

function buildFilterOptions(packages: AleanRoomFlightOption[]): TourFlightFilterOptions {
  const departureCarriers = new Set<string>();
  const arrivalCarriers = new Set<string>();
  const departureAirports = new Set<string>();
  const arrivalAirports = new Set<string>();
  let priceMin = Number.POSITIVE_INFINITY;
  let priceMax = 0;

  for (const tourPackage of packages) {
    if (tourPackage.priceKnown === false) {
      continue;
    }

    priceMin = Math.min(priceMin, tourPackage.totalPrice);
    priceMax = Math.max(priceMax, tourPackage.totalPrice);

    const flight = tourPackage.flight;

    if (!flight) {
      continue;
    }

    const departureCarrier = flight.outbound.carrier.trim();
    const arrivalCarrier = flight.inbound.carrier.trim();
    const departureAirport = flight.outbound.departureAirport.trim();
    const arrivalAirport = flight.outbound.arrivalAirport.trim();

    if (departureCarrier) {
      departureCarriers.add(departureCarrier);
    }

    if (arrivalCarrier) {
      arrivalCarriers.add(arrivalCarrier);
    }

    if (departureAirport) {
      departureAirports.add(departureAirport);
    }

    if (arrivalAirport) {
      arrivalAirports.add(arrivalAirport);
    }
  }

  if (!Number.isFinite(priceMin)) {
    priceMin = 0;
  }

  return {
    departureCarriers: sortedUnique(departureCarriers),
    arrivalCarriers: sortedUnique(arrivalCarriers),
    departureAirports: sortedUnique(departureAirports),
    arrivalAirports: sortedUnique(arrivalAirports),
    priceMin,
    priceMax,
  };
}

function resolveFilters(
  filters: TourFlightFilters | null | undefined,
  options: TourFlightFilterOptions,
): TourFlightFilters {
  if (!filters) {
    return createDefaultTourFlightFilters(options.priceMin, options.priceMax);
  }

  const priceFrom =
    filters.priceFrom > 0 || filters.priceTo > 0 ? filters.priceFrom : options.priceMin;
  const priceTo =
    filters.priceFrom > 0 || filters.priceTo > 0 ? filters.priceTo : options.priceMax;

  return {
    ...filters,
    priceFrom,
    priceTo,
  };
}

function cheapestMatchingByItinerary(
  packages: AleanRoomFlightOption[],
  filters: TourFlightFilters,
): AleanTourFlightListItem[] {
  const best = new Map<string, AleanTourFlightListItem>();

  for (const tourPackage of packages) {
    if (
      !matchesTourFlightFilters(
        {
          totalPrice: tourPackage.totalPrice,
          priceKnown: tourPackage.priceKnown,
          flight: tourPackage.flight,
        },
        filters,
      )
    ) {
      continue;
    }

    const item = toListItem(tourPackage);

    if (!item) {
      continue;
    }

    const current = best.get(item.itineraryKey);

    if (!current || item.totalPrice < current.totalPrice) {
      best.set(item.itineraryKey, item);
    }
  }

  return [...best.values()].sort((left, right) =>
    compareTourFlightSort(
      {
        totalPrice: left.totalPrice,
        priceKnown: left.priceKnown,
        flight: left.flight,
        checkIn: left.checkIn,
      },
      {
        totalPrice: right.totalPrice,
        priceKnown: right.priceKnown,
        flight: right.flight,
        checkIn: right.checkIn,
      },
      filters.sort,
    ),
  );
}

export async function searchAleanRoomFlights(
  params: AleanRoomFlightsRequest,
  filtersInput: TourFlightFilters | null | undefined,
  page: number,
): Promise<AleanTourFlightsListResponse> {
  const payload = await loadCachedFlights(params);
  const filterOptions = buildFilterOptions(payload.flights);
  const filters = resolveFilters(filtersInput, filterOptions);
  const itineraries = cheapestMatchingByItinerary(payload.flights, filters);
  const safePage = Number.isFinite(page) && page > 0 ? Math.trunc(page) : 1;
  const start = (safePage - 1) * PAGE_SIZE;

  return {
    count: itineraries.length,
    page: safePage,
    pageSize: PAGE_SIZE,
    flights: itineraries.slice(start, start + PAGE_SIZE),
    filterOptions,
    hotelCid: payload.hotelCid,
    hotelName: payload.hotelName,
    currency: payload.currency,
    departCityCid: payload.departCityCid,
    departCityName: payload.departCityName,
    roomCategoryCid: payload.roomCategoryCid,
    roomName: payload.roomName,
    tourCid: payload.tourCid,
    tourName: payload.tourName,
    searchToken: payload.searchToken,
    abodeLine: payload.abodeLine,
  };
}

export async function getAleanRoomFlightFares(
  params: AleanRoomFlightsRequest,
  itineraryKey: string,
): Promise<AleanTourFlightsFaresResponse> {
  const payload = await loadCachedFlights(params);
  const fares = expandAleanFareFlights(
    payload.flights
      .filter((tourPackage) => flightItineraryKey(tourPackage.flight) === itineraryKey)
      .sort((left, right) => left.totalPrice - right.totalPrice),
  );

  return {
    itineraryKey,
    fares,
  };
}
