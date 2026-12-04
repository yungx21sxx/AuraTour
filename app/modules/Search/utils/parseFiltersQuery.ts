import type { LocationQuery, LocationQueryValue } from 'vue-router'
import type { FiltersDTO, IFiltersInput } from '~/modules/Search/types/dto.types'

export function defaultFiltersInput(): IFiltersInput {
  return {
    priceRange: null,
    amenitiesId: [],
    foodsId: [],
    housingTypesId: [],
    minRoomCount: null,
    infrastructureId: [],
    listingTypes: []
  }
}

export function cleanObject<T extends object>(obj: T): Partial<T> {
  const entries = Object.entries(obj) as [keyof T, T[keyof T]][]

  return Object.fromEntries(entries.filter(([_, value]) => value != null)) as Partial<T>
}

function parseArrayParam(param: LocationQueryValue | LocationQueryValue[] | undefined): number[] {
  if (!param)
    return []

  const array = Array.isArray(param)
    ? param
    : [param]

  return array
    .filter((value): value is string => typeof value === 'string')
    .map(Number)
    .filter(num => !isNaN(num))
}

function parseNumberParam(
  param: LocationQueryValue | LocationQueryValue[] | undefined
): number | null {
  if (!param)
    return null

  const value = Array.isArray(param)
    ? param[0]
    : param
  const parsed = parseInt(value as string)

  return isNaN(parsed)
    ? null
    : parsed
}

function parseListingTypes(
  param: LocationQueryValue | LocationQueryValue[] | undefined
): ('ALEAN' | 'MANUAL')[] {
  if (!param)
    return []

  const array = Array.isArray(param)
    ? param
    : [param]

  return array.filter(
    (type): type is 'ALEAN' | 'MANUAL' =>
      typeof type === 'string' && (type === 'ALEAN' || type === 'MANUAL')
  )
}

export function parseFiltersQuery(query: LocationQuery): FiltersDTO {
  return {
    priceFrom: parseNumberParam(query.priceFrom),
    priceTo: parseNumberParam(query.priceTo),
    amenitiesId: parseArrayParam(query.amenitiesId),
    foodsId: parseArrayParam(query.foodsId),
    housingTypesId: parseArrayParam(query.housingTypesId),
    minRoomCount: parseNumberParam(query.minRoomCount) ?? 1,
    infrastructureId: parseArrayParam(query.infrastructureId),
    listingTypes: parseListingTypes(query.listingTypes)
  }
}

export function filtersQueryToInput(filters: FiltersDTO): IFiltersInput {
  const { priceFrom, priceTo, minRoomCount, ...rest } = filters

  return {
    ...rest,
    priceRange: priceFrom && priceTo
      ? [priceFrom, priceTo]
      : null,
    minRoomCount: minRoomCount || 1
  }
}

export function filtersInputToDto(filters: IFiltersInput): FiltersDTO {
  return {
    priceFrom: filters.priceRange?.[0] ?? null,
    priceTo: filters.priceRange?.[1] ?? null,
    housingTypesId: filters.housingTypesId,
    amenitiesId: filters.amenitiesId,
    foodsId: filters.foodsId,
    minRoomCount: filters.minRoomCount,
    infrastructureId: filters.infrastructureId,
    listingTypes: filters.listingTypes
  }
}
