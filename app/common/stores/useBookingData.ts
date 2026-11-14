import type {
  ICitySearchItem,
  IHotelSearchItem,
  IListingTypeSearchItem,
} from '#shared/types/response/search.response';

interface IPeopleCount {
  adults: number;
  children: number;
  childrenAges: number[];
}

interface IBookingDates {
  from: Date | null;
  to: Date | null;
}

export const useBookingData = defineStore('bookingData', () => {
  const createPeopleCount = (): IPeopleCount => ({
    adults: 2,
    children: 0,
    childrenAges: [],
  });

  const peopleCount = ref<IPeopleCount>(createPeopleCount());
  const selectedCity = ref<ICitySearchItem | null>(null);
  const selectedListingType = ref<IListingTypeSearchItem | null>(null);
  const selectedHotel = ref<IHotelSearchItem | null>(null);
  const bookingDates = ref<IBookingDates>({
    from: null,
    to: null,
  });

  const setPeopleCount = (count: IPeopleCount) => {
    peopleCount.value = count;
  };

  const setSelectedCity = (city: ICitySearchItem | null) => {
    selectedCity.value = city;
    if (city) {
      selectedHotel.value = null;
      selectedListingType.value = null;
    }
  };

  const setSelectedListingType = (type: IListingTypeSearchItem | null) => {
    selectedListingType.value = type;
    if (type) {
      selectedCity.value = null;
      selectedHotel.value = null;
    }
  };

  const setSelectedHotel = (hotel: IHotelSearchItem | null) => {
    selectedHotel.value = hotel;
    if (hotel) {
      selectedCity.value = null;
      selectedListingType.value = null;
    }
  };

  const setBookingDates = (from: Date | null, to: Date | null) => {
    bookingDates.value = { from, to };
  };

  const resetBookingData = () => {
    peopleCount.value = createPeopleCount();
    selectedCity.value = null;
    selectedListingType.value = null;
    selectedHotel.value = null;
    bookingDates.value = { from: null, to: null };
  };

  return {
    peopleCount,
    selectedCity: readonly(selectedCity),
    selectedListingType: readonly(selectedListingType),
    selectedHotel: readonly(selectedHotel),
    bookingDates: readonly(bookingDates),

    setPeopleCount,
    setSelectedCity,
    setSelectedListingType,
    setSelectedHotel,
    setBookingDates,
    resetBookingData,
  };
});
