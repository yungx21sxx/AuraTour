import type { ISeoPage } from '~/modules/Search/types/response.types';
import { catalogApiService } from '~/modules/Search/services/CatalogApiService';

export const useSeoStore = defineStore('seo', () => {
  const seoPage = ref<ISeoPage | null>(null);
  const listingTypeSEOPage = ref<boolean>(false);
  const cityListingTypeSEOPage = ref<boolean>(false);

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
});
