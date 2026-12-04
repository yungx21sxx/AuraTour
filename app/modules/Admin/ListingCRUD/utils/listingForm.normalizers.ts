import type { ListingPhotoDTO, PricePeriodCreateDTO } from '#shared/types/dto/listing-create.dto'
import type { RoomCreateFormData } from '~/modules/Admin/ListingCRUD/types/form-data.types'

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isString(value: unknown): value is string {
  return typeof value === 'string'
}

export function isNonEmptyString(value: unknown): value is string {
  return isString(value) && value.trim().length > 0
}

export function toNullableNumber(value: unknown): number | null {
  return isNumber(value)
    ? value
    : null
}

export function toNumberArray(value: unknown): number[] {
  return Array.isArray(value)
    ? value.filter(isNumber)
    : []
}

export function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter(isString)
    : []
}

export function normalizePhoto(value: unknown): ListingPhotoDTO | null {
  if (!isRecord(value) || !isNumber(value.photoId) || !isString(value.urlMin)) {
    return null
  }

  return {
    photoId: value.photoId,
    urlMin: value.urlMin
  }
}

export function isDefined<T>(value: T | null): value is T {
  return value !== null
}

export function normalizePricePeriod(value: unknown): PricePeriodCreateDTO | null {
  if (
    !isRecord(value)
    || !isNumber(value.price)
    || !isNumber(value.startDay)
    || !isNumber(value.endDay)
    || !isNumber(value.startMonth)
    || !isNumber(value.endMonth)
  ) {
    return null
  }

  return {
    price: value.price,
    startDay: value.startDay,
    endDay: value.endDay,
    startMonth: value.startMonth,
    endMonth: value.endMonth
  }
}

export function normalizeRoomFormData(value: unknown): RoomCreateFormData | null {
  if (!isRecord(value) || !isNumber(value.id)) {
    return null
  }

  const photos = Array.isArray(value.photos)
    ? value.photos.map(normalizePhoto).filter(isDefined)
    : []
  const pricePeriods = Array.isArray(value.pricePeriods)
    ? value.pricePeriods.map(normalizePricePeriod).filter(isDefined)
    : []

  return {
    id: value.id,
    name: isString(value.name)
      ? value.name
      : null,
    places: toNullableNumber(value.places),
    area: toNullableNumber(value.area),
    roomCount: toNullableNumber(value.roomCount),
    minPrice: toNullableNumber(value.minPrice),
    pricePeriods,
    extraPlaces: isNumber(value.extraPlaces)
      ? value.extraPlaces
      : 0,
    includedDescription: isString(value.includedDescription)
      ? value.includedDescription
      : null,
    amenities: toStringArray(value.amenities),
    photos
  }
}
