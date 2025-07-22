import type { ListingMapItemResponse } from "~/modules/Search/types/response.types";
import type { BookingInfoDTO } from "~/modules/Booking/types/dto.types";
import type { FiltersDTO } from "~/modules/Search/types/dto.types";
import { useDebounce } from "~/modules/Search/composables/useDebounce";
import useCatalog from "~/modules/Search/composables/useCatalog";
import type { IListingMapResponse } from "#shared/types/response/listing.response";
import { catalogApiService } from "~/modules/Search/services/CatalogApiService";

export interface IMapCatalogState {
  mapCatalogIsOpen: boolean;
  mapModalIsOpen: boolean;
  mapListingsList: {
    listings: ListingMapItemResponse[];
    count: number;
  };
}

export interface IMapCatalogMethods {
  fetchMapListingsList(): Promise<IListingMapResponse>;
  loadListingsForMap(): Promise<void>;
}

export default function useMapCatalog() {
  const mapCatalogIsOpen = useState<boolean>("map-catalog-open", () => false);
  const mapModalIsOpen = useState<boolean>("map-modal-open", () => false);

  const mapListingsList = useState<{
    listings: ListingMapItemResponse[];
    count: number;
  }>("map-listings-list");

  const { bookingDTO, filtersDTO } = useCatalog();

  async function fetchMapListingsList(): Promise<IListingMapResponse> {
    return catalogApiService.fetchMapListings(
      bookingDTO.value,
      filtersDTO.value,
    );
  }

  async function loadListingsForMap(): Promise<void> {
    try {
      const { count, listings } = await fetchMapListingsList();
      mapListingsList.value.listings = listings;
      mapListingsList.value.count = count;
    } catch (error) {
      console.error("Ошибка при загрузке данных карты:", error);
      // Keep previous data on error or set empty state
      mapListingsList.value.listings = [];
      mapListingsList.value.count = 0;
    }
  }

  const debouncedRefreshListingList = useDebounce(async () => {
    mapListingsList.value.listings = [];
    await loadListingsForMap();
  }, 400);

  const refreshMapData = async (): Promise<void> => {
    await refreshNuxtData("map-listings-list");
  };

  return {
    // State
    mapCatalogIsOpen,
    mapModalIsOpen,
    mapListingsList: readonly(mapListingsList),

    // Methods
    loadListingsForMap,
    debouncedRefreshListingList,
    fetchMapListingsList,
    refreshMapData,
  };
}
