import type { Feature } from '@yandex/ymaps3-types';

import type {
  ListingCreateDTO,
  ListingPhotoDTO,
  PricePeriodCreateDTO,
  RoomCreateDTO,
} from '~/modules/Admin/ListingCRUD/types/dto.types';
import type {
  ListingCreateFormData,
  RoomCreateFormData,
} from '~/modules/Admin/ListingCRUD/types/form-data.types';
import type {
  InitialDataResponse,
  ListingFormInitialData,
  ListingOwnerData,
  ListingUpdateDataResponse,
} from '~/modules/Admin/ListingCRUD/types/response.types';

export type ListingUserRole = 'TOURIST' | 'LANDLORD' | 'MANAGER' | 'ADMIN';

export const HOTEL_TYPE_IDS = [2, 6, 8] as const;

const LISTING_DRAFT_STORAGE_KEY = 'listingFormData';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function isString(value: unknown): value is string {
  return typeof value === 'string';
}

function isNonEmptyString(value: unknown): value is string {
  return isString(value) && value.trim().length > 0;
}

function toNullableNumber(value: unknown): number | null {
  return isNumber(value) ? value : null;
}

function toNumberArray(value: unknown): number[] {
  return Array.isArray(value) ? value.filter(isNumber) : [];
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter(isString) : [];
}

function normalizePhoto(value: unknown): ListingPhotoDTO | null {
  if (!isRecord(value) || !isNumber(value.photoId) || !isString(value.urlMin)) {
    return null;
  }

  return {
    photoId: value.photoId,
    urlMin: value.urlMin,
  };
}

function isDefined<T>(value: T | null): value is T {
  return value !== null;
}

function normalizePricePeriod(value: unknown): PricePeriodCreateDTO | null {
  if (
    !isRecord(value) ||
    !isNumber(value.price) ||
    !isNumber(value.startDay) ||
    !isNumber(value.endDay) ||
    !isNumber(value.startMonth) ||
    !isNumber(value.endMonth)
  ) {
    return null;
  }

  return {
    price: value.price,
    startDay: value.startDay,
    endDay: value.endDay,
    startMonth: value.startMonth,
    endMonth: value.endMonth,
  };
}

function normalizeRoomFormData(value: unknown): RoomCreateFormData | null {
  if (!isRecord(value) || !isNumber(value.id)) {
    return null;
  }

  const photos = Array.isArray(value.photos)
    ? value.photos.map(normalizePhoto).filter(isDefined)
    : [];
  const pricePeriods = Array.isArray(value.pricePeriods)
    ? value.pricePeriods.map(normalizePricePeriod).filter(isDefined)
    : [];

  return {
    id: value.id,
    name: isString(value.name) ? value.name : null,
    places: toNullableNumber(value.places),
    area: toNullableNumber(value.area),
    roomCount: toNullableNumber(value.roomCount),
    minPrice: toNullableNumber(value.minPrice),
    pricePeriods,
    extraPlaces: isNumber(value.extraPlaces) ? value.extraPlaces : 0,
    includedDescription: isString(value.includedDescription) ? value.includedDescription : null,
    amenities: toStringArray(value.amenities),
    photos,
  };
}

export function createDefaultRoomFormData(roomId: number = Date.now()): RoomCreateFormData {
  return {
    id: roomId,
    name: null,
    places: null,
    area: null,
    roomCount: null,
    minPrice: null,
    pricePeriods: [],
    extraPlaces: 0,
    includedDescription: null,
    amenities: [],
    photos: [],
  };
}

export function createDefaultListingFormData(): ListingCreateFormData {
  return {
    title: null,
    description: null,
    cityId: null,
    typeId: null,
    extraPlaceFreeAge: null,
    extraPlacePrice: null,
    extraPlacesCount: null,
    flatProperties: {
      elevator: false,
      floor: null,
      maxFloor: null,
    },
    address: null,
    minPrice: null,
    places: null,
    roomCount: null,
    area: null,
    minDaysOrder: null,
    seaDistance: null,
    coords: {
      longitude: null,
      width: null,
    },
    amenities: [],
    foodOptions: [],
    photos: [],
    videos: [],
    pricePeriods: [],
    infrastructure: [],
    foodDescription: null,
    rooms: [],
    ownerId: null,
    managerId: null,
  };
}

export function createDefaultInitialData(): ListingFormInitialData {
  const initialData: InitialDataResponse = {
    cities: [],
    amenities: [],
    foodOptions: [],
    infrastructure: [],
    housingTypes: [],
  };

  return {
    ...initialData,
    managers: [],
  };
}

export function isHotelType(typeId: number | null): boolean {
  return typeId !== null && HOTEL_TYPE_IDS.includes(typeId as (typeof HOTEL_TYPE_IDS)[number]);
}

function sortPhotosByPosition<T extends { position?: number }>(photos: T[]): T[] {
  return [...photos].sort((left, right) => (left.position ?? 0) - (right.position ?? 0));
}

export function mapUpdateDataToFormData(response: ListingUpdateDataResponse): {
  formData: ListingCreateFormData;
  ownerData: ListingOwnerData | null;
  listingToUpdateId: number;
  manualListingId: number | null;
} {
  return {
    formData: {
      title: response.title,
      description: response.description,
      minPrice: response.minPrice,
      extraPlacesCount: response.extraPlacesCount,
      extraPlacePrice: response.extraPlacePrice,
      extraPlaceFreeAge: response.extraPlaceFreeAge,
      cityId: response.cityId,
      typeId: response.typeId,
      ownerId: response.ownerId,
      managerId: response.managerId,
      address: response.address,
      places: response.places,
      roomCount: response.roomCount,
      minDaysOrder: response.minDaysOrder,
      flatProperties: response.flatProperties ?? {
        elevator: false,
        floor: null,
        maxFloor: null,
      },
      seaDistance: response.seaDistance,
      area: response.area,
      coords: response.coords,
      amenities: [...response.amenities],
      foodOptions: [...response.foodOptions],
      foodDescription: response.foodDescription,
      infrastructure: [...response.infrastructure],
      photos: sortPhotosByPosition(response.photos),
      videos: [...response.videos],
      pricePeriods: [...response.pricePeriods],
      rooms: response.rooms.map((room) => ({
        ...room,
        photos: sortPhotosByPosition(room.photos),
        pricePeriods: [...room.pricePeriods],
        amenities: [...room.amenities],
      })),
    },
    ownerData: response.owner,
    listingToUpdateId: response.id,
    manualListingId: response.manualListingId,
  };
}

export function restoreListingFormDataFromStorage(): ListingCreateFormData | null {
  if (!import.meta.client) {
    return null;
  }

  const rawValue = localStorage.getItem(LISTING_DRAFT_STORAGE_KEY);
  if (!rawValue) {
    return null;
  }

  try {
    const parsedValue: unknown = JSON.parse(rawValue);
    if (!isRecord(parsedValue)) {
      return null;
    }

    const photos = Array.isArray(parsedValue.photos)
      ? parsedValue.photos
          .map((photo) => {
            const normalizedPhoto = normalizePhoto(photo);
            if (!normalizedPhoto || !isRecord(photo) || !isNumber(photo.position)) {
              return normalizedPhoto;
            }

            return {
              ...normalizedPhoto,
              position: photo.position,
            };
          })
          .filter(isDefined)
      : [];

    const videos = Array.isArray(parsedValue.videos)
      ? parsedValue.videos.filter(
          (video): video is ListingCreateFormData['videos'][number] =>
            isRecord(video) &&
            isNumber(video.videoId) &&
            isString(video.url) &&
            isString(video.title) &&
            isString(video.formatedDuration),
        )
      : [];

    const rooms = Array.isArray(parsedValue.rooms)
      ? parsedValue.rooms.map(normalizeRoomFormData).filter(isDefined)
      : [];

    const pricePeriods = Array.isArray(parsedValue.pricePeriods)
      ? parsedValue.pricePeriods.map(normalizePricePeriod).filter(isDefined)
      : [];

    return {
      title: isString(parsedValue.title) ? parsedValue.title : null,
      description: isString(parsedValue.description) ? parsedValue.description : null,
      minPrice: toNullableNumber(parsedValue.minPrice),
      extraPlacesCount: toNullableNumber(parsedValue.extraPlacesCount),
      extraPlacePrice: toNullableNumber(parsedValue.extraPlacePrice),
      extraPlaceFreeAge: toNullableNumber(parsedValue.extraPlaceFreeAge),
      cityId: toNullableNumber(parsedValue.cityId),
      typeId: toNullableNumber(parsedValue.typeId),
      ownerId: toNullableNumber(parsedValue.ownerId),
      managerId: toNullableNumber(parsedValue.managerId),
      address: isString(parsedValue.address) ? parsedValue.address : null,
      places: toNullableNumber(parsedValue.places),
      roomCount: toNullableNumber(parsedValue.roomCount),
      minDaysOrder: toNullableNumber(parsedValue.minDaysOrder),
      flatProperties:
        isRecord(parsedValue.flatProperties) &&
        typeof parsedValue.flatProperties.elevator === 'boolean'
          ? {
              elevator: parsedValue.flatProperties.elevator,
              floor: toNullableNumber(parsedValue.flatProperties.floor),
              maxFloor: toNullableNumber(parsedValue.flatProperties.maxFloor),
            }
          : {
              elevator: false,
              floor: null,
              maxFloor: null,
            },
      seaDistance: toNullableNumber(parsedValue.seaDistance),
      area: toNullableNumber(parsedValue.area),
      coords: isRecord(parsedValue.coords)
        ? {
            longitude: toNullableNumber(parsedValue.coords.longitude),
            width: toNullableNumber(parsedValue.coords.width),
          }
        : {
            longitude: null,
            width: null,
          },
      amenities: toNumberArray(parsedValue.amenities),
      foodOptions: toNumberArray(parsedValue.foodOptions),
      foodDescription: isString(parsedValue.foodDescription) ? parsedValue.foodDescription : null,
      infrastructure: toNumberArray(parsedValue.infrastructure),
      photos,
      videos,
      pricePeriods,
      rooms,
    };
  } catch (error) {
    console.error('Failed to restore listing draft', error);
    return null;
  }
}

export function persistListingFormDataToStorage(formData: ListingCreateFormData) {
  if (!import.meta.client) {
    return;
  }

  localStorage.setItem(LISTING_DRAFT_STORAGE_KEY, JSON.stringify(formData));
}

export function clearListingFormDataStorage() {
  if (!import.meta.client) {
    return;
  }

  localStorage.removeItem(LISTING_DRAFT_STORAGE_KEY);
}

function validateRoom(
  room: RoomCreateFormData,
  index: number,
): {
  errors: string[];
  roomPayload: RoomCreateDTO | null;
} {
  const roomLabel = `Номер ${index + 1}`;
  const errors: string[] = [];

  if (!isNonEmptyString(room.name)) {
    errors.push(`${roomLabel}: не заполнено название`);
  }

  if (!isNumber(room.places)) {
    errors.push(`${roomLabel}: не указано количество мест`);
  }

  if (!isNumber(room.area)) {
    errors.push(`${roomLabel}: не указана площадь`);
  }

  if (!isNumber(room.roomCount)) {
    errors.push(`${roomLabel}: не указано количество комнат`);
  }

  if (!isNumber(room.minPrice)) {
    errors.push(`${roomLabel}: не указана минимальная цена`);
  }

  if (room.photos.length === 0) {
    errors.push(`${roomLabel}: не загружены фотографии`);
  }

  if (room.amenities.length === 0) {
    errors.push(`${roomLabel}: не указаны удобства`);
  }

  if (errors.length > 0) {
    return {
      errors,
      roomPayload: null,
    };
  }

  if (
    !isNonEmptyString(room.name) ||
    !isNumber(room.places) ||
    !isNumber(room.area) ||
    !isNumber(room.roomCount) ||
    !isNumber(room.minPrice)
  ) {
    return {
      errors: [...errors, `${roomLabel}: некорректные данные номера`],
      roomPayload: null,
    };
  }

  const name = room.name;
  const places = room.places;
  const area = room.area;
  const roomCount = room.roomCount;
  const minPrice = room.minPrice;

  return {
    errors,
    roomPayload: {
      id: room.id,
      name,
      places,
      area,
      roomCount,
      minPrice,
      extraPlaces: room.extraPlaces,
      pricePeriods: [...room.pricePeriods],
      amenities: [...room.amenities],
      includedDescription: room.includedDescription,
      photos: room.photos.map((photo) => ({
        photoId: photo.photoId,
        urlMin: photo.urlMin,
      })),
    },
  };
}

export function buildListingPayload(
  formData: ListingCreateFormData,
  requiresManager: boolean,
): {
  errors: string[];
  payload: ListingCreateDTO | null;
} {
  const errors: string[] = [];

  if (!isNonEmptyString(formData.title)) {
    errors.push("Поле 'Заголовок' не заполнено");
  }

  if (!isNonEmptyString(formData.description)) {
    errors.push("Поле 'Описание' не заполнено");
  }

  if (!isNumber(formData.cityId)) {
    errors.push("Поле 'Город' не заполнено");
  }

  if (!isNumber(formData.typeId)) {
    errors.push("Поле 'Тип объекта' не заполнено");
  }

  if (!isNonEmptyString(formData.address)) {
    errors.push("Поле 'Адрес' не заполнено");
  }

  if (!isNumber(formData.minDaysOrder)) {
    errors.push("Поле 'Минимальное количество дней для бронирования' не заполнено");
  }

  if (!isNumber(formData.seaDistance)) {
    errors.push("Поле 'Расстояние до моря' не заполнено");
  }

  if (!isNumber(formData.coords.longitude)) {
    errors.push("Поле 'Долгота' не заполнено");
  }

  if (!isNumber(formData.coords.width)) {
    errors.push("Поле 'Широта' не заполнено");
  }

  if (requiresManager && !isNumber(formData.managerId)) {
    errors.push('Менеджер не указан');
  }

  if (formData.photos.length === 0) {
    errors.push('Фотографии не загружены');
  }

  const hotelType = isHotelType(formData.typeId);

  if (formData.typeId === 1) {
    if (!isNumber(formData.flatProperties.floor)) {
      errors.push("Поле 'Этаж' не заполнено");
    }

    if (!isNumber(formData.flatProperties.maxFloor)) {
      errors.push("Поле 'Количество этажей в здании' не заполнено");
    }
  }

  if (!hotelType) {
    if (!isNumber(formData.minPrice)) {
      errors.push("Поле 'Минимальная цена' не заполнено");
    }

    if (!isNumber(formData.places)) {
      errors.push("Поле 'Количество мест' не заполнено");
    }

    if (!isNumber(formData.roomCount)) {
      errors.push("Поле 'Количество комнат' не заполнено");
    }

    if (!isNumber(formData.area)) {
      errors.push("Поле 'Площадь' не заполнено");
    }
  }

  const roomValidation = formData.rooms.map(validateRoom);
  const rooms = roomValidation
    .map((result) => result.roomPayload)
    .filter((room): room is RoomCreateDTO => room !== null);

  roomValidation.forEach((result) => {
    errors.push(...result.errors);
  });

  if (hotelType && rooms.length === 0) {
    errors.push('Номера не добавлены');
  }

  if (errors.length > 0) {
    return {
      errors,
      payload: null,
    };
  }

  if (
    !isNonEmptyString(formData.title) ||
    !isNonEmptyString(formData.description) ||
    !isNumber(formData.cityId) ||
    !isNumber(formData.typeId) ||
    !isNonEmptyString(formData.address) ||
    !isNumber(formData.minDaysOrder) ||
    !isNumber(formData.seaDistance) ||
    !isNumber(formData.coords.longitude) ||
    !isNumber(formData.coords.width) ||
    (!hotelType &&
      (!isNumber(formData.minPrice) ||
        !isNumber(formData.places) ||
        !isNumber(formData.roomCount) ||
        !isNumber(formData.area))) ||
    (formData.typeId === 1 &&
      (!isNumber(formData.flatProperties.floor) || !isNumber(formData.flatProperties.maxFloor)))
  ) {
    return {
      errors: [...errors, 'Форма содержит некорректные данные'],
      payload: null,
    };
  }

  const title = formData.title;
  const description = formData.description;
  const cityId = formData.cityId;
  const typeId = formData.typeId;
  const address = formData.address;
  const minDaysOrder = formData.minDaysOrder;
  const seaDistance = formData.seaDistance;
  const longitude = formData.coords.longitude;
  const width = formData.coords.width;

  const minHotelPrice = rooms.reduce<number | null>((currentMin, room) => {
    if (currentMin === null || room.minPrice < currentMin) {
      return room.minPrice;
    }

    return currentMin;
  }, null);
  const minPrice = hotelType ? (minHotelPrice ?? 0) : formData.minPrice;
  const flatProperties =
    typeId === 1
      ? {
          elevator: formData.flatProperties.elevator,
          floor: formData.flatProperties.floor ?? 0,
          maxFloor: formData.flatProperties.maxFloor ?? 0,
        }
      : null;

  return {
    errors: [],
    payload: {
      title,
      description,
      minPrice: minPrice ?? 0,
      extraPlacePrice: formData.extraPlacePrice,
      extraPlaceFreeAge: formData.extraPlaceFreeAge,
      extraPlacesCount: formData.extraPlacesCount,
      cityId,
      typeId,
      ownerId: formData.ownerId,
      managerId: formData.managerId,
      address,
      places: hotelType ? null : formData.places,
      roomCount: hotelType ? null : formData.roomCount,
      minDaysOrder,
      flatProperties,
      seaDistance,
      area: hotelType ? null : formData.area,
      coords: {
        longitude,
        width,
      },
      amenities: [...formData.amenities],
      foodOptions: [...formData.foodOptions],
      infrastructure: [...formData.infrastructure],
      foodDescription: formData.foodDescription,
      photos: formData.photos.map((photo) => ({
        photoId: photo.photoId,
        urlMin: photo.urlMin,
      })),
      videos: formData.videos.map((video) => ({
        videoId: video.videoId,
        url: video.url,
        title: video.title,
        formatedDuration: video.formatedDuration,
      })),
      pricePeriods: [...formData.pricePeriods],
      rooms,
    },
  };
}

export function setAddressFromFeature(formData: ListingCreateFormData, address: Feature) {
  formData.address = address.properties.name;

  if (address.geometry) {
    formData.coords.longitude = address.geometry.coordinates[0];
    formData.coords.width = address.geometry.coordinates[1];
  }
}
