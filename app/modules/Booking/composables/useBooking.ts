// Временный файл для обратной совместимости
// TODO: Удалить после обновления всех компонентов

import { useBookingData } from '../stores/useBookingData';
import { useBookingUI } from '../stores/useBookingUI';
import { useBookingQueryUtils } from './useBookingQueryUtils';
import { useBookingService } from '~/common/services/BookingService';

export function useBooking() {
  const bookingData = useBookingData();
  const bookingUI = useBookingUI();
  const queryUtils = useBookingQueryUtils();
  const bookingService = useBookingService();

  return {
    // Из useBookingData
    peopleCount: bookingData.peopleCount,
    searchMode: bookingData.searchMode,
    selectedDepartCity: bookingData.selectedDepartCity,
    tourAllAbkhazia: bookingData.tourAllAbkhazia,
    selectedCity: bookingData.selectedCity,
    selectedListingType: bookingData.selectedListingType,
    selectedHotel: bookingData.selectedHotel,
    bookingDates: bookingData.bookingDates,
    setPeopleCount: bookingData.setPeopleCount,
    setSearchMode: bookingData.setSearchMode,
    setSelectedDepartCity: bookingData.setSelectedDepartCity,
    setTourAllAbkhazia: bookingData.setTourAllAbkhazia,
    setSelectedCity: bookingData.setSelectedCity,
    setSelectedListingType: bookingData.setSelectedListingType,
    setSelectedHotel: bookingData.setSelectedHotel,
    setBookingDates: bookingData.setBookingDates,
    resetBookingData: bookingData.resetBookingData,

    // Из useBookingUI
    bookingModals: bookingUI.bookingModals,
    openLocationModal: bookingUI.openLocationModal,
    closeLocationModal: bookingUI.closeLocationModal,
    openSetDateModal: bookingUI.openDateModal,
    closeSetDateModal: bookingUI.closeDateModal,

    // Из useBookingQueryUtils
    beautifyDate: queryUtils.beautifyDate,
    describePeopleGroup: queryUtils.describePeopleGroup,
    formatBookingQueryForUrl: queryUtils.formatBookingQueryForUrl,
    parseBookingRouteQuery: queryUtils.parseBookingRouteQuery,
    buildSearchPath: queryUtils.buildSearchPath,

    goToCatalog: bookingService.goToCatalog,
    goToHotel: bookingService.goToHotel,
    getBookingQueryLinkParameters: bookingService.getBookingQueryLinkParameters,
    setBookingFromQuery: bookingService.setBookingFromQuery,
    getSearchPath: bookingService.getSearchPath,

    // Алиасы для обратной совместимости
    chosenCity: bookingData.selectedCity,
    dates: bookingData.bookingDates,
  };
}

// Default export для обратной совместимости
export default useBooking;
