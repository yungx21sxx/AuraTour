import type { FiltersDTO } from '#shared/types/dto/filters.dto';

export type AleanTourSortBy =
  'increase' | 'decrease' | 'popularity' | 'sea-distance' | 'early' | 'last';

export interface AleanTourSearchDTO {
  checkIn: string;
  checkOut: string;
  departCityCid: string;
  adults: number;
  childrenAges: number[];
}

export interface AleanTourCatalogBookingDTO extends AleanTourSearchDTO {
  citySlug: string | null;
}

export interface GetAleanTourListingsDTO {
  booking: AleanTourCatalogBookingDTO;
  filters: FiltersDTO;
  sortBy: AleanTourSortBy;
  managerId: number | null;
}

export interface AleanTourFiltersRequestDTO extends AleanTourSearchDTO {
  cityId: number | null;
}

export interface AleanTourFilterProperty {
  id: number;
  name: string;
  value: string;
  count: number;
}

export interface AleanDepartCityOption {
  id: number;
  cid: string;
  name: string;
}

export interface AleanDepartCitiesResponse {
  cities: AleanDepartCityOption[];
}

export interface AleanTourFiltersResponse {
  priceFrom: number | null;
  priceTo: number | null;
  housingTypes: AleanTourFilterProperty[];
  amenities: AleanTourFilterProperty[];
  foods: AleanTourFilterProperty[];
  infrastructure: AleanTourFilterProperty[];
}
