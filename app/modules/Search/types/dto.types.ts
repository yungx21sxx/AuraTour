import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types';
import type { FiltersDTO } from '#shared/types/dto/filters.dto';

export type { FiltersDTO };

export interface IFiltersInput extends Omit<FiltersDTO, 'priceFrom' | 'priceTo'> {
  priceRange: [number, number] | null;
}

export interface GetAvailableListingsDTO {
  booking: BookingInfoDTO;
  filters: FiltersDTO;
  sortBy: 'increase' | 'decrease' | 'popularity' | 'sea-distance' | 'last' | 'early';
  managerId: null | number;
}
