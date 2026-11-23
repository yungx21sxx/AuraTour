import type { AleanDepartCityOption } from '#shared/types/dto/alean-tour-catalog.dto';
import type {
  ICitySearchItem,
  IListingTypeSearchItem,
} from '#shared/types/response/search.response';
import { useBookingQueryUtils } from '~/common/lib/useBookingQueryUtils';
import useSearch from '~/common/stores/useSearchInitData';
import { useBookingData } from '~/common/stores/useBookingData';

export function useBookingSearchFields() {
  const bookingData = useBookingData();
  const { beautifyDate } = useBookingQueryUtils();
  const { cities, listingTypes, departCities } = useSearch();

  const dates = computed(() => ({
    from: bookingData.bookingDates.from,
    to: bookingData.bookingDates.to,
  }));

  const selectedLocation = computed(() => {
    if (bookingData.searchMode === 'tours') {
      if (bookingData.tourAllAbkhazia) return 'Вся Абхазия';
      return bookingData.selectedCity?.cityName ?? null;
    }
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

  const locationSubtitle = computed(() => {
    if (bookingData.searchMode !== 'tours' || !bookingData.selectedDepartCity) return null;
    return `Вылет из ${bookingData.selectedDepartCity.name}`;
  });

  const searchCities = computed<ICitySearchItem[]>(() => cities.value);
  const searchListingTypes = computed<IListingTypeSearchItem[]>(() => listingTypes.value);
  const searchDepartCities = computed<AleanDepartCityOption[]>(() => departCities.value);

  function handleCitySelect(city: ICitySearchItem) {
    bookingData.setSelectedCity(city);
  }

  function handleDepartCitySelect(city: AleanDepartCityOption) {
    bookingData.setSelectedDepartCity(city);
  }

  function handleAllAbkhaziaSelect() {
    bookingData.setTourAllAbkhazia();
  }

  function hasTourDepartCity() {
    return Boolean(bookingData.selectedDepartCity);
  }

  function hasTourArrival() {
    return bookingData.tourAllAbkhazia || Boolean(bookingData.selectedCity);
  }

  function tourSearchAlert(hasDates: boolean) {
    const missingDepart = !hasTourDepartCity();
    const missingArrival = !hasTourArrival();
    const parts: string[] = [];

    if (missingDepart && missingArrival) {
      parts.push('выберите город вылета и город прилёта');
    } else if (missingDepart) {
      parts.push('выберите город вылета');
    } else if (missingArrival) {
      parts.push('выберите город прилёта');
    }

    if (!hasDates) {
      parts.push('выберите даты заезда и выезда');
    }

    return parts.map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join('. ');
  }

  function handleDateSave(nextDates: { from: Date; to: Date }) {
    bookingData.setBookingDates(nextDates.from, nextDates.to);
  }

  return {
    bookingData,
    dates,
    selectedLocation,
    locationSubtitle,
    searchCities,
    searchListingTypes,
    searchDepartCities,
    beautifyDate,
    handleCitySelect,
    handleDepartCitySelect,
    handleAllAbkhaziaSelect,
    handleDateSave,
    hasTourDepartCity,
    hasTourArrival,
    tourSearchAlert,
  };
}
