import { useCatalog } from '~/modules/Search/stores/useCatalog';
import type { IListingMapResponse } from '#shared/types/response/listing.response';
import { catalogApiService } from '~/modules/Search/services/CatalogApiService';

export default function useMapCatalog() {
  const mapModalIsOpen = useState<boolean>('map-modal-open', () => false);

  const catalog = useCatalog();

  async function fetchMapListingsList(): Promise<IListingMapResponse> {
    return catalogApiService.fetchMapListings(catalog.bookingDTO, catalog.filtersDTO);
  }

  return {
    mapModalIsOpen,
    fetchMapListingsList,
  };
}
