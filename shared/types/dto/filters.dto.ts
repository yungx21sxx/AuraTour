export interface FiltersDTO {
  priceFrom: number;
  priceTo: number;
  amenitiesId: number[];
  foodsId: number[];
  housingTypesId: number[];
  minRoomCount: number;
  infrastructureId: number[];
  listingTypes: ('ALEAN' | 'MANUAL')[];
}
