// Временный файл для обратной совместимости
// TODO: Удалить после обновления всех компонентов

import { useBookingData } from './useBookingData';
import { useBookingUI } from './useBookingUI';
import { useBookingQueryUtils } from './useBookingQueryUtils';
import { BookingService } from '../services/BookingService';

export function useBooking() {
    const bookingData = useBookingData();
    const bookingUI = useBookingUI();
    const queryUtils = useBookingQueryUtils();
    const bookingService = new BookingService();

    return {
        // Из useBookingData
        peopleCount: bookingData.peopleCount,
        selectedCity: bookingData.selectedCity,
        selectedListingType: bookingData.selectedListingType,
        selectedHotel: bookingData.selectedHotel,
        bookingDates: bookingData.bookingDates,
        setPeopleCount: bookingData.setPeopleCount,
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

        // Из BookingService
        goToCatalog: bookingService.goToCatalog.bind(bookingService),
        goToHotel: bookingService.goToHotel.bind(bookingService),
        getBookingQueryLinkParameters: bookingService.getBookingQueryLinkParameters.bind(bookingService),
        setBookingFromQuery: bookingService.setBookingFromQuery.bind(bookingService),
        getSearchPath: bookingService.getSearchPath.bind(bookingService),

        // Алиасы для обратной совместимости
        chosenCity: bookingData.selectedCity,
        dates: bookingData.bookingDates,
    };
}

// Default export для обратной совместимости
export default useBooking;