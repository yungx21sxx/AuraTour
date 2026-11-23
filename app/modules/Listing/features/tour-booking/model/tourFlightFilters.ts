// Адаптеры списка перелётов для UI. Фильтры живут в shared + на сервере.

import type { AleanRoomFlightOption } from '#shared/types/dto/alean-tour-availability.dto';
import type {
  AleanTourFlightListItem,
  TourFlightFilterOptions,
  TourFlightFilters,
} from '#shared/types/dto/alean-tour-flights.dto';
import { createDefaultTourFlightFilters } from '#shared/types/dto/alean-tour-flights.dto';
import { flightPackageKey } from '#shared/utils/tourFlightFilters';
import type { AleanTourQuotedPackage } from '~/modules/Listing/entities/listing/lib/quoteAleanTour';

export type {
  TourBaggageFilter,
  TourDeparturePeriod,
  TourFlightFilterOptions,
  TourFlightFilters,
  TourFlightSort,
  TourRefundFilter,
} from '#shared/types/dto/alean-tour-flights.dto';

export interface TourFlightRow {
  key: string;
  tourPackage: AleanTourQuotedPackage;
}

export function createTourFlightFilters(priceMin: number, priceMax: number): TourFlightFilters {
  return createDefaultTourFlightFilters(priceMin, priceMax);
}

export function emptyTourFlightFilterOptions(): TourFlightFilterOptions {
  return {
    departureCarriers: [],
    arrivalCarriers: [],
    departureAirports: [],
    arrivalAirports: [],
    priceMin: 0,
    priceMax: 0,
  };
}

export function tourPackageKey(tourPackage: AleanTourQuotedPackage, index: number) {
  return [
    index,
    tourPackage.flightId,
    tourPackage.checkIn,
    tourPackage.checkOut,
    tourPackage.packetName,
    tourPackage.placing,
    tourPackage.totalPrice,
  ].join(':');
}

export function tourFlightRows(packages: AleanTourQuotedPackage[]): TourFlightRow[] {
  return packages.map((tourPackage, index) => ({
    key: tourPackageKey(tourPackage, index),
    tourPackage,
  }));
}

export function listItemToRow(item: AleanTourFlightListItem): TourFlightRow {
  return {
    key: item.itineraryKey,
    tourPackage: {
      tourCid: item.tourCid,
      tourName: item.tourName,
      packetName: item.packetName,
      placing: item.placing,
      checkIn: item.checkIn,
      checkOut: item.checkOut,
      nights: item.nights,
      available: 0,
      stayPrice: item.stayPrice,
      flightId: item.flightId,
      flightPrice: item.flightPrice,
      transferName: null,
      transferPrice: 0,
      transferRequired: false,
      totalPrice: item.totalPrice,
      confirmRequired: false,
      hotelOptionSpecial: null,
      services: [],
      mealServices: [],
      flight: item.flight,
      priceKnown: item.priceKnown,
      searchToken: null,
      abodeLine: null,
      transportationLine: null,
    },
  };
}

export function fareToRow(tourPackage: AleanRoomFlightOption): TourFlightRow {
  return {
    key: flightPackageKey(tourPackage.flightId, tourPackage.totalPrice, tourPackage.flight),
    tourPackage: {
      ...tourPackage,
      priceKnown: tourPackage.priceKnown,
      searchToken: tourPackage.searchToken,
      abodeLine: tourPackage.abodeLine,
      transportationLine: tourPackage.transportationLine,
    },
  };
}
