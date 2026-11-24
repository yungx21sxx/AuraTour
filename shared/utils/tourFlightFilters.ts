import type { AleanTourFlight } from '#shared/types/dto/alean-tour-availability.dto';
import type {
  TourBaggageFilter,
  TourDeparturePeriod,
  TourFlightFilters,
  TourFlightSort,
  TourRefundFilter,
} from '#shared/types/dto/alean-tour-flights.dto';

/** Алеан иногда отдаёт «UT268», иногда «UT268 AER-VKO 1015» — для ключа берём только код рейса. */
export function normalizeFlightNumber(value: string) {
  const cleaned = value
    .replace(/^рейс\s*/i, '')
    .replace(/№\s*/g, '')
    .trim()
    .toUpperCase();

  if (!cleaned) {
    return '';
  }

  const match = cleaned.match(/^([A-ZА-ЯЁ]{1,3}\s*\d{1,4})/);

  if (match?.[1]) {
    return match[1].replace(/\s+/g, '');
  }

  return cleaned.split(/\s+/)[0] ?? cleaned;
}

function normalizeFlightDate(value: string) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

  if (iso) {
    return `${iso[1]}-${iso[2]}-${iso[3]}`;
  }

  const dotted = /^(\d{2})\.(\d{2})\.(\d{4})/.exec(value);

  if (dotted) {
    return `${dotted[3]}-${dotted[2]}-${dotted[1]}`;
  }

  return value.trim().slice(0, 10);
}

export function flightItineraryKey(flight: AleanTourFlight | null | undefined) {
  if (!flight) {
    return null;
  }

  const outboundNumber = normalizeFlightNumber(flight.outbound.flightNumber);
  const inboundNumber = normalizeFlightNumber(flight.inbound.flightNumber);

  if (!outboundNumber || !inboundNumber) {
    return null;
  }

  return [
    outboundNumber,
    normalizeFlightDate(flight.outbound.date),
    flight.outbound.departureTime.slice(0, 5),
    inboundNumber,
    normalizeFlightDate(flight.inbound.date),
    flight.inbound.departureTime.slice(0, 5),
  ].join('|');
}

export function flightPackageKey(
  flightId: string,
  totalPrice: number,
  flight: AleanTourFlight | null | undefined,
) {
  return [
    flightId,
    totalPrice,
    flight?.withBaggage ? 1 : 0,
    flight?.backWithBaggage ? 1 : 0,
    flight?.refundable ? 1 : 0,
    flight?.backRefundable ? 1 : 0,
    flight?.baggagePlaces ?? '',
  ].join(':');
}

/**
 * Алеан в UI за BaggagePlaces=1 рисует две строки «багаж только туда» / «только обратно»
 * с одной ценой, хотя SOAP отдаёт оба WithBaggage=true. Дублируем так же.
 */
export function expandAleanFareFlights<T extends { flight: AleanTourFlight | null }>(fares: T[]): T[] {
  const expanded: T[] = [];

  for (const fare of fares) {
    const flight = fare.flight;

    if (
      !flight ||
      flight.fareKnown === false ||
      flight.baggagePlaces !== 1 ||
      !flight.withBaggage ||
      !flight.backWithBaggage
    ) {
      expanded.push(fare);
      continue;
    }

    expanded.push({
      ...fare,
      flight: {
        ...flight,
        id: `${flight.id}:out`,
        withBaggage: true,
        backWithBaggage: false,
      },
    });
    expanded.push({
      ...fare,
      flight: {
        ...flight,
        id: `${flight.id}:back`,
        withBaggage: false,
        backWithBaggage: true,
      },
    });
  }

  return expanded;
}

function baggageKind(flight: AleanTourFlight | null | undefined): TourBaggageFilter | 'unknown' | 'mixed' {
  if (!flight || flight.fareKnown === false) {
    return 'unknown';
  }

  if (flight.withBaggage && flight.backWithBaggage) {
    return 'included';
  }

  if (!flight.withBaggage && !flight.backWithBaggage) {
    return 'none';
  }

  return 'mixed';
}

function refundKind(flight: AleanTourFlight | null | undefined): TourRefundFilter | 'unknown' | 'mixed' {
  if (!flight || flight.fareKnown === false) {
    return 'unknown';
  }

  if (flight.refundable && flight.backRefundable) {
    return 'refundable';
  }

  if (!flight.refundable && !flight.backRefundable) {
    return 'nonrefundable';
  }

  return 'mixed';
}

export function departurePeriod(time: string): TourDeparturePeriod | null {
  const match = /^(\d{2}):(\d{2})/.exec(time);

  if (!match) {
    return null;
  }

  const hour = Number(match[1]);

  if (hour >= 5 && hour < 12) {
    return 'morning';
  }

  if (hour >= 12 && hour < 18) {
    return 'day';
  }

  return 'evening';
}

export function matchesTourFlightFilters(
  input: {
    totalPrice: number;
    priceKnown?: boolean;
    flight: AleanTourFlight | null;
  },
  filters: TourFlightFilters,
) {
  const priceFrom = Math.min(filters.priceFrom, filters.priceTo);
  const priceTo = Math.max(filters.priceFrom, filters.priceTo);
  const { totalPrice, flight } = input;

  if (input.priceKnown !== false && (totalPrice < priceFrom || totalPrice > priceTo)) {
    return false;
  }

  if (filters.departureCarriers.length > 0) {
    const carrier = flight?.outbound.carrier.trim() ?? '';

    if (!filters.departureCarriers.includes(carrier)) {
      return false;
    }
  }

  if (filters.arrivalCarriers.length > 0) {
    const carrier = flight?.inbound.carrier.trim() ?? '';

    if (!filters.arrivalCarriers.includes(carrier)) {
      return false;
    }
  }

  if (filters.departureAirports.length > 0) {
    const airport = flight?.outbound.departureAirport.trim() ?? '';

    if (!filters.departureAirports.includes(airport)) {
      return false;
    }
  }

  if (filters.arrivalAirports.length > 0) {
    const airport = flight?.outbound.arrivalAirport.trim() ?? '';

    if (!filters.arrivalAirports.includes(airport)) {
      return false;
    }
  }

  if (filters.departurePeriods.length > 0) {
    const period = departurePeriod(flight?.outbound.departureTime ?? '');

    if (!period || !filters.departurePeriods.includes(period)) {
      return false;
    }
  }

  if (filters.baggage !== 'any' && baggageKind(flight) !== filters.baggage) {
    return false;
  }

  if (filters.refund !== 'any' && refundKind(flight) !== filters.refund) {
    return false;
  }

  return true;
}

function departureStamp(flight: AleanTourFlight | null, checkIn: string) {
  const date = (flight?.outbound.date || checkIn).slice(0, 10);
  const time = flight?.outbound.departureTime || '00:00';

  return `${date}T${time}`;
}

export function compareTourFlightSort(
  left: { totalPrice: number; priceKnown?: boolean; flight: AleanTourFlight | null; checkIn: string },
  right: { totalPrice: number; priceKnown?: boolean; flight: AleanTourFlight | null; checkIn: string },
  sort: TourFlightSort,
) {
  if (sort === 'cheapest' || sort === 'expensive') {
    const leftPrice = left.priceKnown === false ? null : left.totalPrice;
    const rightPrice = right.priceKnown === false ? null : right.totalPrice;

    if (leftPrice == null || rightPrice == null) {
      if (leftPrice == null && rightPrice == null) {
        return 0;
      }

      return leftPrice == null ? 1 : -1;
    }

    return sort === 'expensive' ? rightPrice - leftPrice : leftPrice - rightPrice;
  }

  if (sort === 'earliest' || sort === 'latest') {
    const compared = departureStamp(left.flight, left.checkIn).localeCompare(
      departureStamp(right.flight, right.checkIn),
    );

    return sort === 'earliest' ? compared : -compared;
  }

  return left.totalPrice - right.totalPrice;
}
