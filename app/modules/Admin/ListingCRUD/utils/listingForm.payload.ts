import type { ListingCreateDTO, RoomCreateDTO } from '#shared/types/dto/listing-create.dto';
import type {
  ListingCreateFormData,
  RoomCreateFormData,
} from '~/modules/Admin/ListingCRUD/types/form-data.types';
import { isRoomsListing } from '~/modules/Admin/ListingCRUD/utils/listingForm.constants';
import {
  isNonEmptyString,
  isNumber,
} from '~/modules/Admin/ListingCRUD/utils/listingForm.normalizers';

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

  const hotelType = isRoomsListing(formData.typeId, formData.hasRooms);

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

  const roomValidation = hotelType ? formData.rooms.map(validateRoom) : [];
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
