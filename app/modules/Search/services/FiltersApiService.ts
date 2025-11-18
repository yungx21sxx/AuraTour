import type { IQueryBooking } from '~/modules/Booking/types/query.types';
import type { IFiltersResponse } from '~/modules/Search/types/response.types';

export interface IFiltersApiService {
  fetchFilters(params: IFiltersBookingParams): Promise<IFiltersResponse>;
}

export interface IFiltersBookingParams {
  cityId: number | null;
  checkIn: Date | null;
  checkOut: Date | null;
  peoples: number;
}

export class FiltersApiService implements IFiltersApiService {
  async fetchFilters(params: IFiltersBookingParams): Promise<IFiltersResponse> {
    return $fetch<IFiltersResponse>('/api/filters/filters-first-load', {
      method: 'POST',
      body: params,
    });
  }
}

// Singleton instance
export const filtersApiService = new FiltersApiService();
