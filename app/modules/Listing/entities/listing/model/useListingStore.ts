import { defineStore } from 'pinia';

import type { AleanHotelDescription } from '#shared/types/response/alean.response';
import type {
  ManualListingDataResponse,
  PhotoResponse,
} from '#shared/types/response/listing.response';
import type { ReservationParams } from '#shared/types/server/alean.soap';
import { PriceUtils } from '#shared/utils/price.utils';
import type { IQueryBooking } from '~/modules/Booking/types/query.types';
import { applyManualListingPrices } from '~/modules/Listing/entities/listing/lib/applyManualListingPrices';
import {
  buildAleanAvailabilityState,
  resetAleanRoomCalculatedPrices,
} from '~/modules/Listing/entities/listing/lib/buildAleanAvailability';
import type {
  HotelOption,
  HotelServiceList,
  ListingSourceType,
  PeopleCount,
  RoomCIDWithOffers,
} from '~/modules/Listing/entities/listing/model/listing.store.types';

const createEmptyManualListing = (): ManualListingDataResponse =>
  ({
    id: 0,
    title: '',
    description: '',
    amenities: [],
    infrastructure: [],
    food: [],
    foodDescription: null,
    photos: [],
    rooms: [],
    pricePeriods: [],
    isHotelType: false,
    places: null,
    area: null,
    roomCount: null,
    flatProperties: null,
    extraPlacesCount: null,
    extraPlacePrice: null,
    extraPlaceFreeAge: null,
  }) as unknown as ManualListingDataResponse;

const createEmptyAleanListing = (): AleanHotelDescription =>
  ({
    id: 0,
    CID: '',
    HotelName: '',
    HotelImageList: [],
    RoomCategoryList: [],
  }) as unknown as AleanHotelDescription;

export const useListingStore = defineStore('listing-store', () => {
  const listing = ref<ManualListingDataResponse>(createEmptyManualListing());
  const aleanListing = ref<AleanHotelDescription>(createEmptyAleanListing());
  const listingSourceType = ref<ListingSourceType>('MANUAL');
  const queryForGoBack = ref<Record<string, unknown> | null>(null);
  const availableRoomsWithPrices = ref<RoomCIDWithOffers[]>([]);
  const availabilityLoadError = ref(false);
  const availabilityLoading = ref(false);
  const hotelAvailableServices = ref<HotelServiceList>([]);
  const hotelOptions = ref<HotelOption[] | null>(null);

  const priceUtils = new PriceUtils();

  const mainListingData = computed(() => {
    return listingSourceType.value === 'MANUAL' ? listing.value : aleanListing.value;
  });

  const listingPhotos = computed<PhotoResponse[]>(() => {
    return listing.value?.photos ?? [];
  });

  function updateListingPrices(
    checkIn: Date | null,
    checkOut: Date | null,
    peopleCount: PeopleCount,
  ) {
    if (!checkIn || !checkOut || !listing.value) {
      return;
    }

    applyManualListingPrices(listing.value, checkIn, checkOut, peopleCount, priceUtils);
  }

  function initListingData(
    listingResponse: ManualListingDataResponse | AleanHotelDescription,
    bookingQuery?: IQueryBooking,
    sourceType: ListingSourceType = 'MANUAL',
  ) {
    if (sourceType === 'ALEAN') {
      aleanListing.value = listingResponse as AleanHotelDescription;
      listingSourceType.value = 'ALEAN';
      return;
    }

    listing.value = listingResponse as ManualListingDataResponse;
    listingSourceType.value = 'MANUAL';

    if (!bookingQuery) {
      return;
    }

    const { checkIn, checkOut, ...peopleCount } = bookingQuery;
    updateListingPrices(checkIn, checkOut, peopleCount);
  }

  async function getAleanAvailability(reservationParams: ReservationParams) {
    if (!aleanListing.value?.RoomCategoryList?.length) {
      availableRoomsWithPrices.value = [];
      hotelAvailableServices.value = [];
      hotelOptions.value = null;
      return;
    }

    try {
      availabilityLoading.value = true;
      availabilityLoadError.value = false;

      const availableRooms = await $fetch('/api/alean/availability', {
        method: 'POST',
        body: reservationParams,
      });

      if (!availableRooms) {
        availabilityLoadError.value = true;
        availableRoomsWithPrices.value = [];
        hotelAvailableServices.value = [];
        hotelOptions.value = null;
        resetAleanRoomCalculatedPrices(aleanListing.value);
        return;
      }

      const nextAvailabilityState = buildAleanAvailabilityState(
        aleanListing.value,
        availableRooms,
        reservationParams,
      );

      hotelOptions.value = nextAvailabilityState.hotelOptions;
      hotelAvailableServices.value = nextAvailabilityState.hotelAvailableServices;
      availableRoomsWithPrices.value = nextAvailabilityState.availableRoomsWithPrices;
      aleanListing.value.RoomCategoryList = nextAvailabilityState.roomCategoryList;
    } catch (error) {
      console.error('Ошибка загрузки доступности Alean:', error);
      availabilityLoadError.value = true;
      availableRoomsWithPrices.value = [];
      hotelAvailableServices.value = [];
      hotelOptions.value = null;
      resetAleanRoomCalculatedPrices(aleanListing.value);
    } finally {
      availabilityLoading.value = false;
    }
  }

  function clearListingData() {
    listing.value = createEmptyManualListing();
    aleanListing.value = createEmptyAleanListing();
    availableRoomsWithPrices.value = [];
    hotelAvailableServices.value = [];
    hotelOptions.value = null;
    availabilityLoadError.value = false;
    availabilityLoading.value = false;
    queryForGoBack.value = null;
    listingSourceType.value = 'MANUAL';
  }

  return {
    listing,
    aleanListing,
    hotelOptions,
    hotelAvailableServices,
    listingSourceType,
    availableRoomsWithPrices,
    mainListingData,
    listingPhotos,
    availabilityLoadError,
    availabilityLoading,
    queryForGoBack,
    initListingData,
    updateListingPrices,
    getAleanAvailability,
    clearListingData,
  };
});
