import type { GetAleanTourListingsDTO } from '#shared/types/dto/alean-tour-catalog.dto';
import type { FiltersDTO } from '#shared/types/dto/filters.dto';
import type {
  IListingCatalogResponse,
  IListingItemResponse,
  IListingMapResponse,
  ITourCatalogResponse,
} from '#shared/types/response/listing.response';
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types';
import type { GetAvailableListingsDTO } from '~/modules/Search/types/dto.types';
import type { ISeoPage } from '~/modules/Search/types/response.types';
import { apiFetch } from '~/common/api/client';

export function fetchAvailableListings(
  params: GetAvailableListingsDTO & { page: number },
): Promise<IListingCatalogResponse> {
  const { page, ...body } = params;

  return apiFetch<IListingCatalogResponse>(`/api/listings/available?page=${page}`, {
    method: 'POST',
    body,
  });
}

export function fetchAvailableTours(
  params: GetAleanTourListingsDTO & { page: number },
): Promise<ITourCatalogResponse> {
  const { page, ...body } = params;

  return apiFetch<ITourCatalogResponse>(`/api/alean-tours/available?page=${page}`, {
    method: 'POST',
    body,
  });
}

export async function fetchSeoPage(
  citySlug: string | null,
  typeSlug: string | null,
): Promise<ISeoPage> {
  const response = await apiFetch<{ seoPage: ISeoPage }>('/api/listings/seo-page', {
    method: 'GET',
    query: {
      citySlug,
      typeSlug,
    },
  });

  return response.seoPage;
}

export function fetchTourMapListings(
  params: GetAleanTourListingsDTO,
): Promise<IListingMapResponse> {
  return apiFetch<IListingMapResponse>('/api/alean-tours/map', {
    method: 'POST',
    body: params,
  });
}

export function fetchMapListings(
  booking: BookingInfoDTO,
  filters: FiltersDTO,
): Promise<IListingMapResponse> {
  return apiFetch<IListingMapResponse>('/api/listings/map', {
    method: 'POST',
    body: {
      booking,
      filters,
    },
  });
}

export function fetchListingsFromPoint(
  ids: number[],
  booking: BookingInfoDTO,
): Promise<IListingItemResponse[]> {
  return apiFetch('/api/listings/listings-from-point', {
    method: 'POST',
    body: {
      IDs: ids,
      booking,
    },
  });
}
