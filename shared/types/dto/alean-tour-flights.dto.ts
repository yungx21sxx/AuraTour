import type {
  AleanRoomFlightOption,
  AleanRoomFlightsRequest,
  AleanTourFlight,
} from './alean-tour-availability.dto';

export type TourFlightSort = 'cheapest' | 'expensive' | 'earliest' | 'latest';
export type TourBaggageFilter = 'any' | 'included' | 'none';
export type TourRefundFilter = 'any' | 'refundable' | 'nonrefundable';
export type TourDeparturePeriod = 'morning' | 'day' | 'evening';

export interface TourFlightFilters {
  departureCarriers: string[];
  arrivalCarriers: string[];
  baggage: TourBaggageFilter;
  refund: TourRefundFilter;
  departurePeriods: TourDeparturePeriod[];
  departureAirports: string[];
  arrivalAirports: string[];
  priceFrom: number;
  priceTo: number;
  sort: TourFlightSort;
}

export interface TourFlightFilterOptions {
  departureCarriers: string[];
  arrivalCarriers: string[];
  departureAirports: string[];
  arrivalAirports: string[];
  priceMin: number;
  priceMax: number;
}

export interface AleanTourFlightListItem {
  itineraryKey: string;
  packageKey: string;
  nights: number;
  totalPrice: number;
  priceKnown: boolean;
  stayPrice: number;
  flightPrice: number;
  checkIn: string;
  checkOut: string;
  tourCid: string | null;
  tourName: string;
  packetName: string;
  placing: string;
  flightId: string;
  flight: AleanTourFlight | null;
}

export interface AleanTourFlightsListResponse {
  count: number;
  page: number;
  pageSize: number;
  flights: AleanTourFlightListItem[];
  filterOptions: TourFlightFilterOptions;
  hotelCid: string;
  hotelName: string;
  currency: string;
  departCityCid: string;
  departCityName: string;
  roomCategoryCid: string;
  roomName: string;
  tourCid: string | null;
  tourName: string | null;
  searchToken: string | null;
  abodeLine: string | null;
}

export interface AleanTourFlightsFaresResponse {
  itineraryKey: string;
  fares: AleanRoomFlightOption[];
}

export interface AleanTourFlightsSearchParams extends AleanRoomFlightsRequest {}

export function createDefaultTourFlightFilters(
  priceMin = 0,
  priceMax = 0,
): TourFlightFilters {
  return {
    departureCarriers: [],
    arrivalCarriers: [],
    baggage: 'any',
    refund: 'any',
    departurePeriods: [],
    departureAirports: [],
    arrivalAirports: [],
    priceFrom: priceMin,
    priceTo: priceMax,
    sort: 'cheapest',
  };
}
