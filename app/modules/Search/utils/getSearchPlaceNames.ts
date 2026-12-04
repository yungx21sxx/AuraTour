import { SEO_LISTING_TYPES } from '~/modules/Search/constants/listingTypes'

export function getSearchPlaceNames(
  citySlug: string | null,
  typeSlug: string | null,
  lookupCity: (slug: string | null) => { cityName: string } | null
) {
  return {
    cityName: lookupCity(citySlug)?.cityName,
    typeName: typeSlug
      ? SEO_LISTING_TYPES.find(type => type.slug === typeSlug)?.name
      : undefined
  }
}
