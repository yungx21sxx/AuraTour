export interface PricePeriodCreateDTO {
  price: number;
  startDay: number;
  endDay: number;
  startMonth: number;
  endMonth: number;
}

export interface ListingPhotoDTO {
  photoId: number;
  urlMin: string;
}

export interface ListingVideoDTO {
  videoId: number;
  url: string;
  title: string;
  formatedDuration: string;
}

export interface RoomCreateDTO {
  id?: number;
  name: string;
  places: number;
  area: number;
  roomCount: number;
  minPrice: number;
  extraPlaces: number;
  pricePeriods: PricePeriodCreateDTO[];
  amenities: string[];
  includedDescription: string | null;
  photos: ListingPhotoDTO[];
}

export interface Coords {
  longitude: number | null;
  width: number | null;
}

export interface ListingCreateDTO {
  id?: number;
  title: string;
  description: string;
  minPrice: number;

  extraPlacePrice: number | null;
  extraPlaceFreeAge: number | null;
  extraPlacesCount: number | null;

  cityId: number;
  typeId: number;

  ownerId: number | null;
  managerId: number | null;

  address: string;
  places: number | null;
  roomCount: number | null;
  minDaysOrder: number;

  //только если
  flatProperties: {
    elevator: boolean;
    floor: number;
    maxFloor: number;
  } | null;

  seaDistance: number;
  area: number | null;
  coords: Coords;
  amenities: number[];
  foodOptions: number[];
  infrastructure: number[];
  foodDescription: string | null;

  photos: ListingPhotoDTO[];
  videos: ListingVideoDTO[];
  pricePeriods: PricePeriodCreateDTO[];

  rooms: RoomCreateDTO[];
}
