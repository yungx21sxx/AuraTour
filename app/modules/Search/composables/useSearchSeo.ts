import useSearch from '~/modules/Booking/composables/useSearch';
import { SEO_LISTING_TYPES } from '~/modules/Search/constants/listingTypes';
import useSeoStore from '~/modules/Search/stores/useSeoStore';
import type { TSearchType } from '~/modules/Search/types/search.types';
import { getDefaultSeoTemplates } from '~/modules/Search/utils/getDefaultSeoTemplates';

export type SeoMeta = {
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
};

export type SeoPayload = {
  meta: SeoMeta;
  source: 'seo-page' | 'default';
};

export default function useSearchSeo() {
  const seoStore = useSeoStore();
  const { getCityBySlug, loadSearchData } = useSearch();
  const templates = getDefaultSeoTemplates();

  const setSeoFlags = (citySlug: string | null, typeSlug: string | null) => {
    if (typeSlug && !citySlug) {
      seoStore.setListingTypeSEOPage(true);
      seoStore.setCityListingTypeSEOPage(false);
      return;
    }

    if (typeSlug && citySlug) {
      seoStore.setListingTypeSEOPage(false);
      seoStore.setCityListingTypeSEOPage(true);
      return;
    }

    seoStore.resetSeoFlags();
  };

  const fetchSeoPage = async (citySlug: string | null, typeSlug: string | null) => {
    setSeoFlags(citySlug, typeSlug);
    await loadSearchData();
    return seoStore.fetchSeoPage(citySlug, typeSlug);
  };

  const getCityName = (citySlug: string | null): string | undefined => {
    if (!citySlug) return undefined;
    return getCityBySlug(citySlug)?.cityName;
  };

  const getTypeName = (typeSlug: string | null): string | undefined => {
    if (!typeSlug) return undefined;
    return SEO_LISTING_TYPES.find((type) => type.slug === typeSlug)?.name;
  };

  const getDefaultTitle = (
    searchType: TSearchType,
    cityName?: string,
    typeName?: string,
  ): string => {
    switch (searchType) {
      case 'ALL':
        return templates.ALL.title;

      case 'CITY-ONLY':
        return cityName ? templates['CITY-ONLY'].title(cityName) : templates.ALL.title;

      case 'CITY-LISTING-TYPE':
        if (cityName && typeName) {
          return templates['CITY-LISTING-TYPE'].title(cityName, typeName);
        }
        return cityName ? `Жилье в ${cityName}` : templates.ALL.title;

      case 'LISTING-TYPE-ONLY':
        return typeName ? templates['LISTING-TYPE-ONLY'].title(typeName) : templates.ALL.title;

      default:
        return templates.ALL.title;
    }
  };

  const getDefaultDescription = (
    searchType: TSearchType,
    cityName?: string,
    typeName?: string,
  ): string => {
    switch (searchType) {
      case 'ALL':
        return templates.ALL.description;

      case 'CITY-ONLY':
        return cityName ? templates['CITY-ONLY'].description(cityName) : templates.ALL.description;

      case 'CITY-LISTING-TYPE':
        if (cityName && typeName) {
          return templates['CITY-LISTING-TYPE'].description(cityName, typeName);
        }
        return cityName ? `Жилье в ${cityName} по выгодным ценам` : templates.ALL.description;

      case 'LISTING-TYPE-ONLY':
        return typeName
          ? templates['LISTING-TYPE-ONLY'].description(typeName)
          : templates.ALL.description;

      default:
        return templates.ALL.description;
    }
  };

  const buildSeoPayload = ({
    searchType,
    citySlug,
    typeSlug,
  }: {
    searchType: TSearchType;
    citySlug: string | null;
    typeSlug: string | null;
  }): SeoPayload => {
    const cityName = getCityName(citySlug);
    const typeName = getTypeName(typeSlug);

    if (seoStore.seoPage.value) {
      return {
        source: 'seo-page',
        meta: {
          title: seoStore.seoPage.value.title,
          description: seoStore.seoPage.value.description,
          ogTitle: seoStore.seoPage.value.title,
          ogDescription: seoStore.seoPage.value.description,
          ogImage: 'https://aura-tour-abkhazia.ru' + seoStore.seoPage.value.photoUrl,
        },
      };
    }

    const title = getDefaultTitle(searchType, cityName, typeName);
    const description = getDefaultDescription(searchType, cityName, typeName);

    return {
      source: 'default',
      meta: {
        title,
        description,
        ogTitle: title,
        ogDescription: description,
      },
    };
  };

  return {
    // State
    seoPage: seoStore.seoPage,
    listingTypeSEOPage: seoStore.listingTypeSEOPage,
    cityListingTypeSEOPage: seoStore.cityListingTypeSEOPage,

    // Methods
    fetchSeoPage,
    buildSeoPayload,
    getCityName,
    getTypeName,
  };
}
