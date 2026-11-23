import { ofetch } from 'ofetch';
import {
  normalizeDepartCities,
  type AleanDepartCityRecord,
} from './reference/depart-cities';
import { normalizeTours, type AleanToursResult, type GetToursQuery } from './tours/normalize';

const BASE_URL = 'https://sapi.alean.ru:3443/services';
const USERNAME = 'Lana2015АТАб';
const PASSWORD = 'Aura-tur15';

export interface AleanHotelListItem {
  id: number;
  name: string;
  resortId: number;
  hotelCategoryId: number;
  shortName: string;
  cid: string;
}

interface AleanResortListItem {
  id: number;
  countryId: number;
}

interface AleanListResponse<T> {
  version: string;
  data: T[];
}

interface AleanContentType {
  Name: string;
  Description?: string;
  DescriptionUrl?: string;
}

interface AleanContentTreeType extends AleanContentType {
  ContentList?: AleanContentTreeType[];
}

interface AleanCoordinates {
  Latitude: string;
  Longitude: string;
  MaxZoom?: number;
}

interface AleanDistance {
  Name: string;
  Distance: string;
}

interface AleanImage {
  Url: string;
  Index: string;
  Description?: string;
}

interface AleanMeal {
  Period?: string;
  System?: string;
  Kind?: string;
  Description?: string;
}

interface AleanRoomCategory {
  RoomCategoryShortName: string;
  RoomCategoryName?: string;
  RoomCategoryDescription?: string;
  RoomTypeCID?: string;
  RoomTypeShortName: string;
  RoomTypeName?: string;
  RoomCategoryCID?: string;
  Quantity?: string;
  Building?: string;
  RoomArea?: string;
  BaseSeatQuantity?: string;
  ExtSeatQuantity?: string;
  ExtSeatKind?: string;
  View?: string;
  Announcement?: string;
  Inactive?: boolean | string;
  InteriorList?: AleanContentTreeType[];
  RoomImageList?: AleanImage[];
}

export interface AleanHotelDescription {
  CID: string;
  HotelTypeCID: string;
  HotelTypeName: string;
  HotelTypeShortName: string;
  HotelCategoryCID?: string;
  HotelCategoryName?: string;
  HotelName: string;
  HotelShortName: string;
  TownShortName: string;
  TownName: string;
  AreaName?: string;
  RegionName?: string;
  CountryName: string;
  Address?: string;
  Level?: string;
  Description?: string;
  Announcement?: string;
  Advantages?: string;
  QuantitySeats?: string;
  CheckInTime?: string;
  CheckOutTime?: string;
  FirstLastService?: string;
  BuiltYear?: string;
  ReconstructionYear?: string;
  PriceIncludes?: string;
  ExtraCharged?: string;
  SpecialRequirements?: string;
  RequiredDocuments?: string;
  AnimalsAllowed?: string;
  ChildrenCampCategory?: string;
  Territory?: string;
  WaterSupply?: string;
  HowToReach?: string;
  Video?: string;
  MapUrl?: string;
  Coordinates?: AleanCoordinates;
  DistanceList?: AleanDistance[];
  WorkPeriod?: AleanContentType;
  RoomCategoryList?: AleanRoomCategory[];
  MealList?: AleanMeal[];
  InfrastructureObjectList?: AleanContentTreeType[];
  HotelImageList?: AleanImage[];
  ServiceList?: AleanContentTreeType[];
  EntertainmentServiceList?: AleanContentTreeType[];
  SportServiceList?: AleanContentTreeType[];
  MedicalService?: Record<string, unknown>;
  SPAServiceList?: AleanContentTreeType[];
  BeachList?: AleanContentTreeType[];
  ForChildren?: Record<string, unknown>;
  ConferenceCapabilities?: Record<string, unknown>;
  GroupHotelList?: Array<{ CID: string }>;
}

export class AleanRestService {
  private readonly client = ofetch.create({
    baseURL: BASE_URL,
    headers: {
      Accept: 'application/json',
      Authorization: 'Basic ' + Buffer.from(`${USERNAME}:${PASSWORD}`).toString('base64'),
    },
  });

  async getResorts() {
    return this.client<AleanListResponse<AleanResortListItem>>('/json/', {
      params: { action: 'GetResorts' },
    });
  }

  async getHotels() {
    return this.client<AleanListResponse<AleanHotelListItem>>('/json/', {
      params: { action: 'GetHotels' },
    });
  }

  async getHotelDescription(id: number) {
    return this.client<AleanHotelDescription>('/json/', {
      params: { action: 'GetHotelDescription', id },
    });
  }

  /** Справочник городов вылета. Это не города Абхазии: Москва, Адлер и остальные. */
  async getDepartCities(): Promise<AleanDepartCityRecord[]> {
    const raw = await this.client<unknown>('/json/', {
      params: { action: 'GetDepartCities' },
    });

    return normalizeDepartCities(raw);
  }

  /**
   * Каталог туров. `resorts` — id курортов города через запятую.
   * Пагинации нет: ответ — самые дешёвые предложения, каждая строка это номер и дата.
   * Окно dateFrom–dateTo не шире 3 дней.
   */
  async getTours(query: GetToursQuery): Promise<AleanToursResult> {
    const params: Record<string, string | number> = {
      action: 'GetTours',
      count: query.count,
      dateFrom: query.dateFrom,
      dateTo: query.dateTo,
      adults: query.adults,
      kids: query.kids,
      nightsMin: query.nightsMin,
      nightsMax: query.nightsMax,
    };

    if (query.countryCID) params.countryCID = query.countryCID;
    if (query.countryId != null) params.countryId = query.countryId;
    if (query.departCityCID) params.departCityCID = query.departCityCID;
    if (query.kidsAges) params.kidsAges = query.kidsAges;
    if (query.hotelCIDs) params.hotelCIDs = query.hotelCIDs;
    if (query.resorts) params.resorts = query.resorts;
    if (query.currencyCode) params.currencyCode = query.currencyCode;
    if (query.ticketsIncluded != null) params.ticketsIncluded = query.ticketsIncluded;
    if (query.getLine != null) params.getLine = query.getLine;

    const raw = await this.client<unknown>('/json/', { params });

    return normalizeTours(raw);
  }
}
