import type {
  Coords,
  ListingPhotoDTO,
  ListingVideoDTO,
  PricePeriodCreateDTO,
} from '#shared/types/dto/listing-create.dto';

export interface ListingOption {
  id: number;
  name: string;
  value: string;
}

export interface ListingCityOption {
  id: number;
  name: string;
  regionId: number;
}

export interface ManagerOption {
  id: number;
  fullName: string;
}

export type InitialDataResponse = {
  cities: ListingCityOption[];
  amenities: ListingOption[];
  foodOptions: ListingOption[];
  infrastructure: ListingOption[];
  housingTypes: ListingOption[];
};

export type ListingFormInitialData = InitialDataResponse & {
  managers: ManagerOption[];
};

export interface ListingOwnerData {
  id: number;
  name: string;
  surname: string;
  email: string | null;
}

export interface PhotoUploadResponse {
  photoId: number;
  urlMin: string;
}

export interface VideoUploadResponse {
  formatedDuration: string;
  videoId: number;
  url: string;
  title: string;
}

export interface RoomUpdateDataResponse {
  id: number;
  name: string;
  places: number;
  area: number;
  roomCount: number;
  minPrice: number;
  extraPlaces: number;
  includedDescription: string | null;
  amenities: string[];
  photos: Array<ListingPhotoDTO & { position?: number }>;
  pricePeriods: PricePeriodCreateDTO[];
}

export interface ListingUpdateDataResponse {
  id: number;
  manualListingId: number | null;
  title: string;
  description: string;
  minPrice: number | null;
  extraPlacesCount: number | null;
  extraPlacePrice: number | null;
  extraPlaceFreeAge: number | null;
  cityId: number | null;
  typeId: number | null;
  ownerId: number | null;
  managerId: number | null;
  address: string;
  places: number | null;
  roomCount: number | null;
  minDaysOrder: number;
  flatProperties: {
    elevator: boolean;
    floor: number | null;
    maxFloor: number | null;
  } | null;
  seaDistance: number | null;
  area: number | null;
  coords: Coords;
  amenities: number[];
  foodOptions: number[];
  infrastructure: number[];
  foodDescription: string | null;
  photos: Array<ListingPhotoDTO & { position?: number }>;
  videos: ListingVideoDTO[];
  pricePeriods: PricePeriodCreateDTO[];
  rooms: RoomUpdateDataResponse[];
  owner: ListingOwnerData | null;
}
