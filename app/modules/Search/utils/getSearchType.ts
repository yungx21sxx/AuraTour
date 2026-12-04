import type { TSearchType } from '~/modules/Search/types/search.types'

export function getSearchType(citySlug: string | null, typeSlug: string | null): TSearchType {
  if (citySlug && typeSlug)
    return 'CITY-LISTING-TYPE'
  if (citySlug)
    return 'CITY-ONLY'
  if (typeSlug)
    return 'LISTING-TYPE-ONLY'
  return 'ALL'
}
