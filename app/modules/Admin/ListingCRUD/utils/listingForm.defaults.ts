import type {
  ListingCreateFormData,
  RoomCreateFormData,
} from '~/modules/Admin/ListingCRUD/types/form-data.types';
import type {
  InitialDataResponse,
  ListingFormInitialData,
} from '#shared/types/response/listing-update-data.response';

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
    hasRooms: false,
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
