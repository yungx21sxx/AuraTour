import type { CatalogCalculatedPrices } from '#shared/utils/price.utils';

export type ListingSourceType = 'MANUAL' | 'ALEAN';

export interface CatalogCardBase {
  CID: string | null;
  createdAt: string;
  validated: boolean;
  avatar: string | null;
  address: string;
  city: string;
  id: number;
  photos: string[];
  title: string;
  sourceType: ListingSourceType;
  seaDistance: number | null;
  distanceList:
    | {
        Distance: string;
        Name: string;
      }[]
    | null;
  reviewCount: number;
  averageRating: number;
  minPrice: number;
  roomCount: number | null;
  isHotelType: boolean;
  infrastructure: string[] | null;
}

export interface IListingItemResponse extends CatalogCardBase {
  places: number | null;
  area: number | null;
  calculatedPrices: CatalogCalculatedPrices | null;
}

export interface ITourCatalogItemResponse extends CatalogCardBase {
  packagePrice: number;
  nightsCount: number;
  mealCode: string | null;
}

export type CatalogListItem = IListingItemResponse | ITourCatalogItemResponse;

export interface IListingCatalogResponse {
  count: number;
  listings: IListingItemResponse[];
}

export interface ITourCatalogResponse {
  count: number;
  listings: ITourCatalogItemResponse[];
}

export interface ListingMapPoint {
  id: number;
  longitude: number;
  latitude: number;
  address: string;
  calculatedPrices: CatalogCalculatedPrices | null;
  minPrice: number;
  isHotelType: boolean;
}

export interface IListingMapResponse {
  count: number;
  points: ListingMapPoint[];
}

export interface ManualListingDataResponse extends MainListingData {
  extraPlacesCount: number | null;
  extraPlacePrice: number | null;
  extraPlaceFreeAge: number | null;
  isHotelType: boolean;
  description: string;
  minDaysOrder: number;
  flatProperties: {
    maxFloor: number;
    elevator: boolean;
    floor: number;
  } | null;
  places: number | null;
  roomCount: number | null;
  area: number | null;
  photos: PhotoResponse[];
  videos: VideoResponse[];
  pricePeriods: PricePeriodResponse[];
  foodDescription: string | null;
  rooms: ManualRoomDataResponse[];
  /** Средний балл отзывов по шкале 10. Нет, если оценённых отзывов нет. */
  averageRating: number | null;
  reviewCount: number;
}

export interface ManualRoomDataResponse {
  id: number;
  name: string;
  places: number;
  extraPlaces: number | null;
  area: number;
  roomCount: number;
  minPrice: number;
  pricePeriods: PricePeriodResponse[];
  calculatedPrices: CatalogCalculatedPrices | null;
  amenities: string[];
  photos: PhotoResponse[];
  includedDescription: string | null;
}

export interface PhotoResponse {
  id: number;
  index: number;
  urlMin: string;
  urlFull: string;
}

export interface VideoResponse {
  id: number;
  url: string;
  title: string;
  duration: string;
  formatedDuration: string;
}

export interface MainListingData {
  // Базовые идентификаторы
  id: number;
  createdAt: string;
  CID?: string;
  isHotelType: boolean;
  score: number;
  highestScore: number;
  lowestScore: number;
  // Статусы и источники
  validated: boolean;
  sourceType: 'ALEAN' | 'MANUAL';

  // География
  city: {
    id: number;
    name: string;
    slug: string;
    region: {
      id: number;
      name: string;
    };
  };
  type: {
    id: number;
    name: string;
    value: string;
  };
  seaDistance: number | null;
  address: string;

  // Для карточек
  title: string;
  minPrice: number;
  hotelLevel: number | null;

  // Пространственные данные
  longitude: number;
  latitude: number;

  // Владельцы и менеджеры
  manager?: {
    id: number;
    avatar: string | null;
    name: string;
    phone: string | null;
    maxMessengerLink: string | null;
    telegram: string | null;
  };

  // Связанные сущности
  amenities: string[];
  food: string[];
  infrastructure: string[];
  statistics?: {
    id: number;
    date: string;
    views: number;
    likes: number;
    favorites: number;
    bookings: number;
    submits: number;
    revenue: number;
  }[];
  owner?: {
    id: number;
    name: string;
    phone: string;
  };
  calculatedPrices: CatalogCalculatedPrices | null;
}

export interface PricePeriodResponse {
  startDay: number;
  endDay: number;

  startMonth: number;
  endMonth: number;

  price: number;
}

export interface ListingLookupItem {
  id: number;
  title: string;
  city: string;
  sourceType: ListingSourceType;
  cid: string | null;
}

export interface ListingLookupResponse {
  listings: ListingLookupItem[];
}

export interface AdminListingTablePerson {
  id: number;
  name: string;
}

export type AdminListingPriceCoverage =
  | {
      kind: 'season';
      startMonth: number;
      startDay: number;
      endMonth: number;
      endDay: number;
    }
  | {
      kind: 'dates';
      start: string;
      end: string;
    };

export interface AdminListingTableItem {
  id: number;
  cid: string | null;
  title: string;
  createdAt: string;
  city: string;
  address: string;
  sourceType: ListingSourceType;
  housingType: string;
  minPrice: number | null;
  priceCoverage: AdminListingPriceCoverage | null;
  manager: AdminListingTablePerson | null;
  owner: AdminListingTablePerson | null;
  score: number;
}

export interface AdminListingTableResponse {
  listings: AdminListingTableItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}
