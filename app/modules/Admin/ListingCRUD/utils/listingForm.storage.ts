import type { ListingCreateFormData } from '~/modules/Admin/ListingCRUD/types/form-data.types'
import {
  isDefined,
  isNumber,
  isRecord,
  isString,
  normalizePhoto,
  normalizePricePeriod,
  normalizeRoomFormData,
  toNullableNumber,
  toNumberArray
} from '~/modules/Admin/ListingCRUD/utils/listingForm.normalizers'

const LISTING_DRAFT_STORAGE_KEY = 'listingFormData'

export function restoreListingFormDataFromStorage(): ListingCreateFormData | null {
  if (!import.meta.client) {
    return null
  }

  const rawValue = localStorage.getItem(LISTING_DRAFT_STORAGE_KEY)
  if (!rawValue) {
    return null
  }

  try {
    const parsedValue: unknown = JSON.parse(rawValue)
    if (!isRecord(parsedValue)) {
      return null
    }

    const photos = Array.isArray(parsedValue.photos)
      ? parsedValue.photos
          .map((photo) => {
            const normalizedPhoto = normalizePhoto(photo)
            if (!normalizedPhoto || !isRecord(photo) || !isNumber(photo.position)) {
              return normalizedPhoto
            }

            return {
              ...normalizedPhoto,
              position: photo.position
            }
          })
          .filter(isDefined)
      : []

    const videos = Array.isArray(parsedValue.videos)
      ? parsedValue.videos.filter(
          (video): video is ListingCreateFormData['videos'][number] =>
            isRecord(video)
            && isNumber(video.videoId)
            && isString(video.url)
            && isString(video.title)
            && isString(video.formatedDuration)
        )
      : []

    const rooms = Array.isArray(parsedValue.rooms)
      ? parsedValue.rooms.map(normalizeRoomFormData).filter(isDefined)
      : []

    const pricePeriods = Array.isArray(parsedValue.pricePeriods)
      ? parsedValue.pricePeriods.map(normalizePricePeriod).filter(isDefined)
      : []

    return {
      title: isString(parsedValue.title)
        ? parsedValue.title
        : null,
      description: isString(parsedValue.description)
        ? parsedValue.description
        : null,
      minPrice: toNullableNumber(parsedValue.minPrice),
      extraPlacesCount: toNullableNumber(parsedValue.extraPlacesCount),
      extraPlacePrice: toNullableNumber(parsedValue.extraPlacePrice),
      extraPlaceFreeAge: toNullableNumber(parsedValue.extraPlaceFreeAge),
      cityId: toNullableNumber(parsedValue.cityId),
      typeId: toNullableNumber(parsedValue.typeId),
      hasRooms: typeof parsedValue.hasRooms === 'boolean'
        ? parsedValue.hasRooms
        : rooms.length > 0,
      ownerId: toNullableNumber(parsedValue.ownerId),
      managerId: toNullableNumber(parsedValue.managerId),
      address: isString(parsedValue.address)
        ? parsedValue.address
        : null,
      places: toNullableNumber(parsedValue.places),
      roomCount: toNullableNumber(parsedValue.roomCount),
      minDaysOrder: toNullableNumber(parsedValue.minDaysOrder),
      flatProperties:
        isRecord(parsedValue.flatProperties)
        && typeof parsedValue.flatProperties.elevator === 'boolean'
          ? {
              elevator: parsedValue.flatProperties.elevator,
              floor: toNullableNumber(parsedValue.flatProperties.floor),
              maxFloor: toNullableNumber(parsedValue.flatProperties.maxFloor)
            }
          : {
              elevator: false,
              floor: null,
              maxFloor: null
            },
      seaDistance: toNullableNumber(parsedValue.seaDistance),
      area: toNullableNumber(parsedValue.area),
      coords: isRecord(parsedValue.coords)
        ? {
            longitude: toNullableNumber(parsedValue.coords.longitude),
            width: toNullableNumber(parsedValue.coords.width)
          }
        : {
            longitude: null,
            width: null
          },
      amenities: toNumberArray(parsedValue.amenities),
      foodOptions: toNumberArray(parsedValue.foodOptions),
      foodDescription: isString(parsedValue.foodDescription)
        ? parsedValue.foodDescription
        : null,
      infrastructure: toNumberArray(parsedValue.infrastructure),
      photos,
      videos,
      pricePeriods,
      rooms
    }
  } catch (error) {
    console.error('Failed to restore listing draft', error)
    return null
  }
}

export function persistListingFormDataToStorage(formData: ListingCreateFormData) {
  if (!import.meta.client) {
    return
  }

  localStorage.setItem(LISTING_DRAFT_STORAGE_KEY, JSON.stringify(formData))
}

export function clearListingFormDataStorage() {
  if (!import.meta.client) {
    return
  }

  localStorage.removeItem(LISTING_DRAFT_STORAGE_KEY)
}
