import type { Feature } from '@yandex/ymaps3-types';

import type {
  ListingOwnerData,
  ListingUpdateDataResponse,
} from '#shared/types/response/listing-update-data.response';
import type { ListingCreateFormData } from '~/modules/Admin/ListingCRUD/types/form-data.types';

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
      hasRooms: response.rooms.length > 0,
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

export function setAddressFromFeature(formData: ListingCreateFormData, address: Feature) {
  formData.address = address.properties.name;

  if (address.geometry) {
    formData.coords.longitude = address.geometry.coordinates[0];
    formData.coords.width = address.geometry.coordinates[1];
  }
}
