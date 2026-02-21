export interface FiltersDTO {
  priceFrom: number | null;
  priceTo: number | null;
  amenitiesId: number[];
  foodsId: number[];
  housingTypesId: number[];
  minRoomCount: number | null;
  infrastructureId: number[];
  listingTypes: ('ALEAN' | 'MANUAL')[];
}
