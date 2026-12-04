export type SeoKind = 'none' | 'type' | 'city-type'

export function getSearchRedirectPath({
  citySlug,
  typeSlug,
  seoKind,
  newCitySlug
}: {
  citySlug: string | null
  typeSlug: string | null
  seoKind: SeoKind
  newCitySlug?: string | null
}): string {
  if (seoKind === 'type') {
    return newCitySlug
      ? `/search/city/${newCitySlug}`
      : '/search'
  }

  if (seoKind === 'city-type') {
    return citySlug
      ? `/search/city/${citySlug}`
      : '/search'
  }

  if (citySlug && !typeSlug) {
    return `/search/city/${newCitySlug || citySlug}`
  }

  if (newCitySlug) {
    return `/search/city/${newCitySlug}`
  }

  if (!citySlug && typeSlug) {
    return `/search/type/${typeSlug}`
  }

  return '/search'
}
