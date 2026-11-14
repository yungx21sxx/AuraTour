export interface ICitySearchItem {
  id: number;
  cityName: string;
  regionName: string;
  slug: string;
  listingsCount: number;
  minPrice: number;
  seoPage: boolean;
}

export interface IListingTypeSearchItem {
  id: number;
  name: string;
  slug: string;
  listingsCount: number;
  minPrice: number;
  seoPage: boolean;
}

export interface IHotelSearchItem {
  id: number;
  name: string;
  sourceType: 'ALEAN' | 'MANUAL';
  CID: string | null;
}

export interface IMultiSearchResponse {
  cities: ICitySearchItem[];
  listingTypes: IListingTypeSearchItem[];
  hotels: IHotelSearchItem[];
}

export interface ISearchInitResponse {
  cities: ICitySearchItem[];
  listingTypes: IListingTypeSearchItem[];
}
