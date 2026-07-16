import { defineStore } from 'pinia';

import type { AleanHotelDescription } from '#shared/types/response/alean.response';
import type {
  ManualListingDataResponse,
  PhotoResponse,
} from '#shared/types/response/listing.response';
import { PriceUtils } from '#shared/utils/price.utils';
import type { IQueryBooking } from '~/modules/Booking/types/query.types';
import { applyManualListingPrices } from '~/modules/Listing/entities/listing/lib/applyManualListingPrices';
import {
  type AleanAvailabilityState,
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
      resetAleanAvailability();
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

  function resetAleanAvailability() {
    availableRoomsWithPrices.value = [];
    hotelAvailableServices.value = [];
    hotelOptions.value = null;
    aleanListing.value = {
      ...aleanListing.value,
      RoomCategoryList: resetAleanRoomCalculatedPrices(aleanListing.value),
    };
  }

  function setAleanAvailabilityState(nextAvailabilityState: AleanAvailabilityState) {
    hotelOptions.value = nextAvailabilityState.hotelOptions;
    hotelAvailableServices.value = nextAvailabilityState.hotelAvailableServices;
    availableRoomsWithPrices.value = nextAvailabilityState.availableRoomsWithPrices;
    aleanListing.value = {
      ...aleanListing.value,
      RoomCategoryList: nextAvailabilityState.roomCategoryList,
    };
  }

  function clearListingData() {
    listing.value = createEmptyManualListing();
    aleanListing.value = createEmptyAleanListing();
    resetAleanAvailability();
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
    queryForGoBack,
    initListingData,
    updateListingPrices,
    setAleanAvailabilityState,
    resetAleanAvailability,
    clearListingData,
  };
});
