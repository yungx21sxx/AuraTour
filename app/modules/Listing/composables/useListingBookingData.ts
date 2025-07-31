import {useBookingQueryUtils} from "~/modules/Booking";
import type {AleanCalculatedPrice} from "#shared/types/response/alean.response";

interface ListingBookingData {
    checkIn: Date | null;
    checkOut: Date | null;
    adults: number;
    childrenAges: number[]
}

interface ListingCalculatedPrices {
    totalPrice: number,
    dailyPrice: number,
    nightsCount: number
}

const listingBookingDataDefault: ListingBookingData = {
    checkIn: null,
    checkOut: null,
    adults: 2,
    childrenAges: []
}

export function useListingBookingData() {
    const {
        parseBookingRouteQuery
    } = useBookingQueryUtils();

    const listingBookingData = useState<ListingBookingData>(() => listingBookingDataDefault);
    const selectedRoomID = useState<number | null>(() => null);
    const listingCalculatedPrices = useState<AleanCalculatedPrice | null>(() => null);

    const setListingBookingData = (data: ListingBookingData) => {
        listingBookingData.value = data;
    }

    return {
        listingBookingData,
        selectedRoomID,
        setListingBookingData,
        parseBookingRouteQuery
    }
}