export interface FetchCatalogBookingInfoDTO {
  cityId: number | null;
  checkIn: Date;
  checkOut: Date;
}

export interface FetchSimilarListingsDTO {
  typeId: number;
  listingId: number;
}

export interface FiltersDTO {
  priceFrom: number;
  priceTo: number;
  amenitiesId: number[];
  foodsId: number[];
  housingTypesId: number[];
  minRoomCount: number;
  infrastructureId: number[];
}

export interface GetAvailableListingsDTO {
  booking: FetchCatalogBookingInfoDTO;
  filters: FiltersDTO | null;
  sortBy: 'increase' | 'decrease' | 'popularity' | 'sea-distance' | 'early' | 'last';
}
