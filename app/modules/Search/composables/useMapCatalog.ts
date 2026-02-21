import useCatalog from '~/modules/Search/composables/useCatalog';
import type { IListingMapResponse } from '#shared/types/response/listing.response';
import { catalogApiService } from '~/modules/Search/services/CatalogApiService';

export default function useMapCatalog() {
  const mapModalIsOpen = useState<boolean>('map-modal-open', () => false);

  const { bookingDTO, filtersDTO } = useCatalog();

  async function fetchMapListingsList(): Promise<IListingMapResponse> {
    return catalogApiService.fetchMapListings(bookingDTO.value, filtersDTO.value);
  }

  return {
    mapModalIsOpen,
    fetchMapListingsList,
  };
}
