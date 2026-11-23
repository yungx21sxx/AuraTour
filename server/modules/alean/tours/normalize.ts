export interface AleanTourOffer {
  offerId: string | null;
  tourName: string | null;
  tourCid: string | null;
  hotelCid: string;
  hotelId: number | null;
  resortId: number | null;
  checkInDate: string | null;
  checkOutDate: string | null;
  nights: number | null;
  roomTypeName: string | null;
  htPlaceName: string | null;
  mealCode: string | null;
  mealId: number | null;
  price: number | null;
  hotelPrice: number | null;
  ticketsIncluded: number | null;
  hotelIsInStop: number | null;
  fewPlacesInHotel: number | null;
  hasEconomTicketsDpt: number | null;
  hasEconomTicketsRtn: number | null;
  hasBusinessTicketsDpt: number | null;
  hasBusinessTicketsRtn: number | null;
  searchToken: string | null;
  line: string | null;
  tline: string | null;
  trline: string | null;
  finder: string | null;
}

export interface AleanToursResult {
  searchToken: string | null;
  departureTownShortName: string | null;
  departCityId: number | null;
  tours: AleanTourOffer[];
}

export interface GetToursQuery {
  count: number;
  countryCID?: string;
  countryId?: number;
  departCityCID?: string;
  dateFrom: string;
  dateTo: string;
  adults: number;
  kids: number;
  kidsAges?: string;
  nightsMin: number;
  nightsMax: number;
  hotelCIDs?: string;
  resorts?: string;
  currencyCode?: string;
  ticketsIncluded?: number;
  getLine?: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function pick(record: Record<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    const value = record[key];

    if (value !== undefined && value !== null && value !== '') {
      return value;
    }
  }

  return undefined;
}

function asIdString(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  return null;
}

function asInt(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.trunc(value);
  }

  if (typeof value === 'string' && value.trim() && Number.isFinite(Number(value))) {
    return Math.trunc(Number(value));
  }

  return null;
}

function asText(value: unknown): string | null {
  if (typeof value === 'string' && value.trim()) {
    return value.trim();
  }

  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  return null;
}

function collectRecords(raw: unknown, collectionKeys: string[]): Record<string, unknown>[] {
  if (Array.isArray(raw)) {
    return raw.filter(isRecord);
  }

  if (!isRecord(raw)) {
    return [];
  }

  for (const key of collectionKeys) {
    const nested = raw[key];

    if (Array.isArray(nested)) {
      return nested.filter(isRecord);
    }

    if (isRecord(nested)) {
      const nestedRecords = collectRecords(nested, collectionKeys);

      if (nestedRecords.length > 0) {
        return nestedRecords;
      }

      return [nested];
    }
  }

  return [];
}

function readTour(
  record: Record<string, unknown>,
  searchToken: string | null,
): AleanTourOffer | null {
  const hotelCid = asIdString(pick(record, ['hotelCID', 'hotelCid', 'HotelCID']));

  if (!hotelCid) {
    return null;
  }

  return {
    offerId: asIdString(pick(record, ['offerId', 'OfferId'])),
    tourName: asText(pick(record, ['tourName', 'TourName'])),
    tourCid: asIdString(pick(record, ['tourCID', 'tourCid', 'TourCID'])),
    hotelCid,
    hotelId: asInt(pick(record, ['hotelId', 'HotelId'])),
    resortId: asInt(pick(record, ['resortId', 'ResortId'])),
    checkInDate: asText(pick(record, ['CheckInDate', 'checkInDate'])),
    checkOutDate: asText(pick(record, ['CheckOutDate', 'checkOutDate'])),
    nights: asInt(pick(record, ['nights', 'Nights'])),
    roomTypeName: asText(pick(record, ['roomTypeName', 'RoomTypeName'])),
    htPlaceName: asText(pick(record, ['htPlaceName', 'HtPlaceName'])),
    mealCode: asText(pick(record, ['mealCode', 'MealCode'])),
    mealId: asInt(pick(record, ['mealId', 'MealId'])),
    price: asInt(pick(record, ['price', 'Price'])),
    hotelPrice: asInt(pick(record, ['hotelPrice', 'HotelPrice'])),
    ticketsIncluded: asInt(pick(record, ['ticketsIncluded', 'TicketsIncluded'])),
    hotelIsInStop: asInt(pick(record, ['hotelIsInStop', 'HotelIsInStop'])),
    fewPlacesInHotel: asInt(pick(record, ['fewPlacesInHotel', 'FewPlacesInHotel'])),
    hasEconomTicketsDpt: asInt(pick(record, ['hasEconomTicketsDpt', 'HasEconomTicketsDpt'])),
    hasEconomTicketsRtn: asInt(pick(record, ['hasEconomTicketsRtn', 'HasEconomTicketsRtn'])),
    hasBusinessTicketsDpt: asInt(pick(record, ['hasBusinessTicketsDpt', 'HasBusinessTicketsDpt'])),
    hasBusinessTicketsRtn: asInt(pick(record, ['hasBusinessTicketsRtn', 'HasBusinessTicketsRtn'])),
    searchToken: asText(pick(record, ['searchToken', 'SearchToken'])) ?? searchToken,
    line: asText(pick(record, ['line', 'Line'])),
    tline: asText(pick(record, ['tline', 'Tline'])),
    trline: asText(pick(record, ['trline', 'Trline'])),
    finder: asText(pick(record, ['finder', 'Finder'])),
  };
}

/** Приводит ответ GetTours к списку предложений. hotelCID всегда строка. searchToken с корня копируется на каждый тур. */
export function normalizeTours(raw: unknown): AleanToursResult {
  const root = isRecord(raw) ? raw : {};
  const nested =
    [raw, root.getToursResult, root.GetToursResult, root.result].find(isRecord) ?? root;
  const searchToken = asText(pick(nested, ['searchToken', 'SearchToken']));
  const records = collectRecords(raw, [
    'data',
    'tour',
    'tours',
    'Tour',
    'getToursResult',
    'GetToursResult',
  ]);

  return {
    searchToken,
    departureTownShortName: asText(
      pick(nested, ['departureTownShortName', 'DepartureTownShortName']),
    ),
    departCityId: asInt(pick(nested, ['departCityId', 'DepartCityId'])),
    tours: records.flatMap((record) => {
      const tour = readTour(record, searchToken);
      return tour ? [tour] : [];
    }),
  };
}
