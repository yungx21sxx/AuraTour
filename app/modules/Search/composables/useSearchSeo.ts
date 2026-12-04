import type { TSearchType } from '~/modules/Search/types/search.types'
import useSearch from '~/common/stores/useSearchInitData'
import { useSearchStore } from '~/modules/Search/stores/useSearchStore'
import { getDefaultSeoTemplates } from '~/modules/Search/utils/getDefaultSeoTemplates'
import { getSearchPlaceNames } from '~/modules/Search/utils/getSearchPlaceNames'

export interface SeoMeta {
  title: string
  description: string
  ogTitle?: string
  ogDescription?: string
  ogImage?: string
}

export interface SeoPayload {
  meta: SeoMeta
  source: 'seo-page' | 'default'
}

export default function useSearchSeo() {
  const search = useSearchStore()
  const { getCityBySlug, loadSearchData } = useSearch()
  const templates = getDefaultSeoTemplates()

  const fetchSeoPage = async (citySlug: string | null, typeSlug: string | null) => {
    const nuxtApp = useNuxtApp()
    await loadSearchData()
    return nuxtApp.runWithContext(() => search.loadSeoPage(citySlug, typeSlug))
  }

  const getDefaultTitle = (
    searchType: TSearchType,
    cityName?: string,
    typeName?: string
  ): string => {
    switch (searchType) {
      case 'ALL':
        return templates.ALL.title

      case 'CITY-ONLY':
        return cityName
          ? templates['CITY-ONLY'].title(cityName)
          : templates.ALL.title

      case 'CITY-LISTING-TYPE':
        if (cityName && typeName) {
          return templates['CITY-LISTING-TYPE'].title(cityName, typeName)
        }
        return cityName
          ? `Жилье в ${cityName}`
          : templates.ALL.title

      case 'LISTING-TYPE-ONLY':
        return typeName
          ? templates['LISTING-TYPE-ONLY'].title(typeName)
          : templates.ALL.title

      default:
        return templates.ALL.title
    }
  }

  const getDefaultDescription = (
    searchType: TSearchType,
    cityName?: string,
    typeName?: string
  ): string => {
    switch (searchType) {
      case 'ALL':
        return templates.ALL.description

      case 'CITY-ONLY':
        return cityName
          ? templates['CITY-ONLY'].description(cityName)
          : templates.ALL.description

      case 'CITY-LISTING-TYPE':
        if (cityName && typeName) {
          return templates['CITY-LISTING-TYPE'].description(cityName, typeName)
        }
        return cityName
          ? `Жилье в ${cityName} по выгодным ценам`
          : templates.ALL.description

      case 'LISTING-TYPE-ONLY':
        return typeName
          ? templates['LISTING-TYPE-ONLY'].description(typeName)
          : templates.ALL.description

      default:
        return templates.ALL.description
    }
  }

  const buildSeoPayload = ({
    searchType,
    citySlug,
    typeSlug
  }: {
    searchType: TSearchType
    citySlug: string | null
    typeSlug: string | null
  }): SeoPayload => {
    const { cityName, typeName } = getSearchPlaceNames(citySlug, typeSlug, getCityBySlug)

    if (search.seoPage) {
      return {
        source: 'seo-page',
        meta: {
          title: search.seoPage.title,
          description: search.seoPage.description,
          ogTitle: search.seoPage.title,
          ogDescription: search.seoPage.description,
          ogImage: `https://aura-tour-abkhazia.ru${search.seoPage.photoUrl}`
        }
      }
    }

    const title = getDefaultTitle(searchType, cityName, typeName)
    const description = getDefaultDescription(searchType, cityName, typeName)

    return {
      source: 'default',
      meta: {
        title,
        description,
        ogTitle: title,
        ogDescription: description
      }
    }
  }

  return {
    seoPage: computed(() => search.seoPage),
    fetchSeoPage,
    buildSeoPayload
  }
}
