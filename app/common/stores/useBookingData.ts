import type { AleanDepartCityOption } from '#shared/types/dto/alean-tour-catalog.dto';
import type {
  ICitySearchItem,
  IHotelSearchItem,
  IListingTypeSearchItem,
} from '#shared/types/response/search.response';

export type BookingSearchMode = 'housing' | 'tours';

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
  const searchMode = ref<BookingSearchMode>('housing');
  const selectedCity = ref<ICitySearchItem | null>(null);
  const selectedDepartCity = ref<AleanDepartCityOption | null>(null);
  const tourAllAbkhazia = ref(false);
  const selectedListingType = ref<IListingTypeSearchItem | null>(null);
  const selectedHotel = ref<IHotelSearchItem | null>(null);
  const bookingDates = ref<IBookingDates>({
    from: null,
    to: null,
  });

  const setPeopleCount = (count: IPeopleCount) => {
    peopleCount.value = count;
  };

  const setSearchMode = (mode: BookingSearchMode) => {
    searchMode.value = mode;
    if (mode === 'tours') {
      selectedHotel.value = null;
      selectedListingType.value = null;
    }
  };

  const setSelectedDepartCity = (city: AleanDepartCityOption | null) => {
    selectedDepartCity.value = city;
  };

  const setTourAllAbkhazia = () => {
    tourAllAbkhazia.value = true;
    selectedCity.value = null;
  };

  const setSelectedCity = (city: ICitySearchItem | null) => {
    selectedCity.value = city;
    if (city) {
      tourAllAbkhazia.value = false;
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
    searchMode.value = 'housing';
    selectedCity.value = null;
    selectedDepartCity.value = null;
    tourAllAbkhazia.value = false;
    selectedListingType.value = null;
    selectedHotel.value = null;
    bookingDates.value = { from: null, to: null };
  };

  return {
    peopleCount,
    searchMode: readonly(searchMode),
    selectedCity: readonly(selectedCity),
    selectedDepartCity: readonly(selectedDepartCity),
    tourAllAbkhazia: readonly(tourAllAbkhazia),
    selectedListingType: readonly(selectedListingType),
    selectedHotel: readonly(selectedHotel),
    bookingDates: readonly(bookingDates),

    setPeopleCount,
    setSearchMode,
    setSelectedDepartCity,
    setTourAllAbkhazia,
    setSelectedCity,
    setSelectedListingType,
    setSelectedHotel,
    setBookingDates,
    resetBookingData,
  };
});
