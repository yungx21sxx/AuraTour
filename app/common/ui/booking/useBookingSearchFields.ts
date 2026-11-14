import { useBookingQueryUtils } from '~/common/lib/useBookingQueryUtils';
import useSearch from '~/common/stores/useSearchInitData';
import { useBookingData } from '~/common/stores/useBookingData';
import type {
  ICitySearchItem,
  IListingTypeSearchItem,
} from '#shared/types/response/search.response';

export function useBookingSearchFields() {
  const bookingData = useBookingData();
  const { beautifyDate } = useBookingQueryUtils();
  const { cities, listingTypes } = useSearch();

  const dates = computed(() => ({
    from: bookingData.bookingDates.from,
    to: bookingData.bookingDates.to,
  }));

  const selectedLocation = computed(() => {
    if (bookingData.selectedHotel) {
      return bookingData.selectedHotel.name;
    }
    if (bookingData.selectedListingType) {
      return bookingData.selectedListingType.name;
    }
    if (bookingData.selectedCity) {
      return bookingData.selectedCity.cityName;
    }
    return null;
  });

  const searchCities = computed<ICitySearchItem[]>(() => cities.value);
  const searchListingTypes = computed<IListingTypeSearchItem[]>(() => listingTypes.value);

  function handleCitySelect(city: ICitySearchItem) {
    bookingData.setSelectedCity(city);
  }

  function handleDateSave(nextDates: { from: Date; to: Date }) {
    bookingData.setBookingDates(nextDates.from, nextDates.to);
  }

  return {
    bookingData,
    dates,
    selectedLocation,
    searchCities,
    searchListingTypes,
    beautifyDate,
    handleCitySelect,
    handleDateSave,
  };
}
