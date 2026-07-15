import type { AleanCalculatedPrice } from '#shared/types/response/alean.response';

export type ListingSourceType = 'MANUAL' | 'ALEAN';

export type RoomCIDWithOffers = {
  RoomCategoryCID: string;
  RoomOffers: AleanCalculatedPrice[];
};

export type PeopleCount = {
  adults: number;
  children: number;
  childrenAges: number[];
};

export type HotelServiceList = Array<{
  ServiceID: string;
  ServiceTypeCID: string;
  ServiceTypeName: string;
  CID: string;
  Name: string;
  ServiceMethod: string;
}>;

export type HotelOption = {
  HotelOptionID: string;
  InitialAge: string;
  NoPlaceTo: string;
  Special: string;
};
