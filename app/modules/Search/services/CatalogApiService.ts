import type { GetAvailableListingsDTO } from "~/modules/Search/types/dto.types";
import type {
  IListingCatalogResponse,
  ISeoPage,
} from "~/modules/Search/types/response.types";
import type { IListingMapResponse } from "#shared/types/response/listing.response";
import type { IListingPreviewResponse } from "~~/types/response.types";
import type { BookingInfoDTO } from "~/modules/Booking/types/dto.types";

export interface ICatalogApiService {
  fetchAvailableListings(
    params: GetAvailableListingsDTO & { page: number },
  ): Promise<IListingCatalogResponse>;
  fetchSeoPage(
    citySlug: string | null,
    typeSlug: string | null,
  ): Promise<ISeoPage>;
  fetchMapListings(
    booking: BookingInfoDTO,
    filters: any,
  ): Promise<IListingMapResponse>;
  fetchListingsFromPoint(
    IDs: number[],
    booking: BookingInfoDTO,
  ): Promise<IListingPreviewResponse[]>;
}

export class CatalogApiService implements ICatalogApiService {
  async fetchAvailableListings(
    params: GetAvailableListingsDTO & { page: number },
  ): Promise<IListingCatalogResponse> {
    const { page, ...body } = params;

    return $fetch(`/api/listings/available?page=${page}`, {
      method: "POST",
      body,
    });
  }

  async fetchSeoPage(
    citySlug: string | null,
    typeSlug: string | null,
  ): Promise<ISeoPage> {
    const response = await $fetch<{ seoPage: ISeoPage }>(
      "/api/listings/seo-page",
      {
        method: "GET",
        query: {
          citySlug,
          typeSlug,
        },
      },
    );

    return response.seoPage;
  }

  async fetchMapListings(
    booking: BookingInfoDTO,
    filters: any,
  ): Promise<IListingMapResponse> {
    return $fetch<IListingMapResponse>("/api/listings/map", {
      method: "POST",
      body: {
        booking,
        filters,
      },
    });
  }

  async fetchListingsFromPoint(
    IDs: number[],
    booking: BookingInfoDTO,
  ): Promise<IListingPreviewResponse[]> {
    return $fetch(`/api/listings/listings-from-point`, {
      method: "POST",
      body: {
        IDs,
        booking,
      },
    });
  }
}

// Singleton instance
export const catalogApiService = new CatalogApiService();
