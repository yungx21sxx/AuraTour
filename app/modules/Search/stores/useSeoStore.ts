import type { ISeoPage } from '~/modules/Search/types/response.types';
import { catalogApiService } from '~/modules/Search/services/CatalogApiService';

export default function useSeoStore() {
  const seoPage = useState<ISeoPage | null>('seoPage', () => null);
  const listingTypeSEOPage = useState<boolean>('listingTypeSEOPage', () => false);
  const cityListingTypeSEOPage = useState<boolean>('cityListingTypeSEOPage', () => false);

  const fetchSeoPage = async (
    citySlug: string | null,
    typeSlug: string | null,
  ): Promise<ISeoPage | null> => {
    if (!citySlug && !typeSlug) {
      seoPage.value = null;
      return null;
    }

    const page = await catalogApiService.fetchSeoPage(citySlug, typeSlug);
    seoPage.value = page;
    return page;
  };

  const setListingTypeSEOPage = (value: boolean) => {
    listingTypeSEOPage.value = value;
  };

  const setCityListingTypeSEOPage = (value: boolean) => {
    cityListingTypeSEOPage.value = value;
  };

  const resetSeoFlags = () => {
    listingTypeSEOPage.value = false;
    cityListingTypeSEOPage.value = false;
  };

  const resetSeoPage = () => {
    seoPage.value = null;
  };

  return {
    // State
    seoPage: readonly(seoPage),
    listingTypeSEOPage: readonly(listingTypeSEOPage),
    cityListingTypeSEOPage: readonly(cityListingTypeSEOPage),

    // Methods
    fetchSeoPage,
    setListingTypeSEOPage,
    setCityListingTypeSEOPage,
    resetSeoFlags,
    resetSeoPage,
  };
}
