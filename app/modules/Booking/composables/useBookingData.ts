import type { LocationQuery } from "vue-router";
import type { ICitySearchItem, IListingTypeSearchItem } from "~/modules/Booking/types/response.types";
import type { IHotelSearchItem } from "~/types/search.types";

interface IPeopleCount {
    adults: number;
    children: number;
    childrenAges: (number)[];
}

interface IBookingDates {
    from: Date | null;
    to: Date | null;
}

export function useBookingData() {
    const peopleCountDefault = {
        adults: 2,
        children: 0,
        childrenAges: []
    };

    const peopleCount = useState<IPeopleCount>('booking-people-count', () => ({
        ...peopleCountDefault
    }));

    const selectedCity = useState<ICitySearchItem | null>('booking-selected-city', () => null);
    const selectedListingType = useState<IListingTypeSearchItem | null>('booking-selected-listing-type', () => null);
    const selectedHotel = useState<IHotelSearchItem | null>('booking-selected-hotel', () => null);
    
    const bookingDates = useState<IBookingDates>('booking-dates', () => ({
        from: null,
        to: null,
    }));

    const setPeopleCount = (count: IPeopleCount) => {
        peopleCount.value = count;
    };

    const setSelectedCity = (city: ICitySearchItem | null) => {
        selectedCity.value = city;
        // Сбрасываем отель и тип жилья при выборе города
        if (city) {
            selectedHotel.value = null;
            selectedListingType.value = null;
        }
    };

    const setSelectedListingType = (type: IListingTypeSearchItem | null) => {
        selectedListingType.value = type;
        // Сбрасываем город и отель при выборе типа жилья
        if (type) {
            selectedCity.value = null;
            selectedHotel.value = null;
        }
    };

    const setSelectedHotel = (hotel: IHotelSearchItem | null) => {
        selectedHotel.value = hotel;
        // Сбрасываем город и тип жилья при выборе отеля
        if (hotel) {
            selectedCity.value = null;
            selectedListingType.value = null;
        }
    };

    const setBookingDates = (from: Date | null, to: Date | null) => {
        bookingDates.value = { from, to };
    };

    const resetBookingData = () => {
        peopleCount.value = { ...peopleCountDefault };
        selectedCity.value = null;
        selectedListingType.value = null;
        selectedHotel.value = null;
        bookingDates.value = { from: null, to: null };
    };

    return {
        // State
        peopleCount,
        selectedCity: readonly(selectedCity),
        selectedListingType: readonly(selectedListingType),
        selectedHotel: readonly(selectedHotel),
        bookingDates: readonly(bookingDates),
        
        // Actions
        setPeopleCount,
        setSelectedCity,
        setSelectedListingType,
        setSelectedHotel,
        setBookingDates,
        resetBookingData,
    };
};