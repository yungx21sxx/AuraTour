import type { AleanTourFiltersRequestDTO } from '#shared/types/dto/alean-tour-catalog.dto';
import type { IFiltersResponse } from '~/modules/Search/types/response.types';
import { apiFetch } from '~/common/api/client';

export interface FiltersBookingParams {
  cityId: number | null;
  checkIn: Date | null;
  checkOut: Date | null;
  peoples: number;
}

export function fetchFilters(params: FiltersBookingParams): Promise<IFiltersResponse> {
  return apiFetch<IFiltersResponse>('/api/filters/filters-first-load', {
    method: 'POST',
    body: params,
  });
}

export function fetchTourFilters(params: AleanTourFiltersRequestDTO): Promise<IFiltersResponse> {
  return apiFetch<IFiltersResponse>('/api/alean-tours/filters-first-load', {
    method: 'POST',
    body: params,
  });
}
