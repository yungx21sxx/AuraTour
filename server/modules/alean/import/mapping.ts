import type { AleanImportResultItem } from '#shared/types/admin/alean-import'

export interface CityLookupItem { id: number, slug: string, name: string }
export interface ListingTypeLookupItem { id: number, value: string, name: string }
export interface ExistingAleanListingItem {
  id: number
  CID: string | null
  title: string
  city: {
    name: string
  }
  aleanListingData: {
    CatalogID: number
    CID: string
    HotelName: string
    TownName: string
  } | null
}

export function getCitySlugByAleanResortId(resortId: number): string | undefined {
  const citiesSlugsCompareWithAleanResortIDs: Record<string, number[]> = {
    'gagra': [102, 1134, 1704],
    'picunda': [1482, 106, 109, 1710, 1343],
    'candripsh': [1707],
    'gudauta': [116, 1053, 1170, 1224],
    'novyy-afon': [123],
    'ochamchyra': [603],
    'suhum': [1040, 111, 1337, 1640]
  }

  return Object.entries(citiesSlugsCompareWithAleanResortIDs).find(([, resortIds]) =>
    resortIds.includes(resortId)
  )?.[0]
}

export function getListingTypeSlug(hotelTypeName: string): string {
  const typesSlugsCompareWithHotelTypeName: Record<string, string[]> = {
    'guest-house': ['гостевой дом'],
    'cottages': ['коттедж/вилла'],
    'hotels': [
      'отель/гостиница',
      'санаторий',
      'эко-отель',
      'бутик-отель',
      'мини-отель',
      'пансионат',
      'оздоровительный комплекс',
      'апарт-отель',
      'апартаменты/квартиры'
    ]
  }

  const normalized = hotelTypeName.trim().toLowerCase()

  return (
    Object.entries(typesSlugsCompareWithHotelTypeName).find(([, names]) =>
      names.includes(normalized)
    )?.[0] ?? 'hotels'
  )
}

export function parseLevel(input: string | null | undefined): number | null {
  if (!input || typeof input !== 'string') {
    return null
  }

  const match = input
    .trim()
    .toLowerCase()
    .match(/^(\d+)/)

  if (!match?.[1]) {
    return null
  }

  const level = Number.parseInt(match[1], 10)
  return Number.isNaN(level)
    ? null
    : level
}

export function parseNumberOrZero(input: string | number | null | undefined) {
  const value = typeof input === 'number'
    ? input
    : Number.parseFloat(input ?? '')
  return Number.isFinite(value)
    ? value
    : 0
}

export function parseNumberOrNull(input: string | number | null | undefined) {
  const value = typeof input === 'number'
    ? input
    : Number.parseInt(input ?? '', 10)
  return Number.isFinite(value)
    ? value
    : null
}

export function getErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message
  }

  return String(error)
}

export function buildResultItem({
  catalogId,
  cid,
  title,
  cityName
}: {
  catalogId: number | null
  cid: string
  title: string
  cityName: string
}): AleanImportResultItem {
  return {
    id: `${catalogId ?? 'unknown'}:${cid}`,
    catalogId,
    cid,
    title,
    cityName,
    href: `/hotel/${cid}`
  }
}
