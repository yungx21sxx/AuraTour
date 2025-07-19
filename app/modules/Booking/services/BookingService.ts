import type { LocationQuery } from "vue-router";
import { useBookingData } from '../composables/useBookingData';
import { useBookingQueryUtils } from '../composables/useBookingQueryUtils';
import type {IHotelSearchItem} from '~/types/search.types';

export class BookingService {
    private bookingData = useBookingData();
    private queryUtils = useBookingQueryUtils();

    async goToCatalog(): Promise<void> {
        const { selectedCity, selectedListingType, selectedHotel, bookingDates, peopleCount } = this.bookingData;
        
        // Если выбран отель, переходим на его страницу
        if (selectedHotel.value) {
            await this.goToHotel(selectedHotel.value);
            return;
        }

        const { formatBookingQueryForUrl, buildSearchPath } = this.queryUtils;

        const path = buildSearchPath(
            selectedCity.value?.slug || null,
            selectedListingType.value?.slug || null,
            true
        );

        const query = formatBookingQueryForUrl(
            bookingDates.value.from,
            bookingDates.value.to,
            peopleCount.value.adults,
            peopleCount.value.children,
            peopleCount.value.childrenAges
        );

        await navigateTo({
            path,
            query,
        }, {
            external: true,
        });
    }

    async goToHotel(hotel: IHotelSearchItem): Promise<void> {
        const { bookingDates, peopleCount } = this.bookingData;
        const { formatBookingQueryForUrl } = this.queryUtils;

        const query = formatBookingQueryForUrl(
            bookingDates.value.from,
            bookingDates.value.to,
            peopleCount.value.adults,
            peopleCount.value.children,
            peopleCount.value.childrenAges
        );

        const url = hotel.sourceType === 'MANUAL' ? `/listing/${hotel.id}` : `/hotel/${hotel.CID}`

        await navigateTo({
            path: url,
            query,
        }, {
            external: true,
        });
    }

    getBookingQueryLinkParameters() {
        const { bookingDates, peopleCount } = this.bookingData;
        const { formatBookingQueryForUrl } = this.queryUtils;

        return formatBookingQueryForUrl(
            bookingDates.value.from,
            bookingDates.value.to,
            peopleCount.value.adults,
            peopleCount.value.children,
            peopleCount.value.childrenAges
        );
    }

    setBookingFromQuery(query: LocationQuery): void {
        const { parseBookingRouteQuery } = this.queryUtils;
        const { setPeopleCount, setBookingDates } = this.bookingData;

        const parsedQuery = parseBookingRouteQuery(query);
        
        setBookingDates(parsedQuery.checkIn, parsedQuery.checkOut);

        setPeopleCount({
            adults: parsedQuery.adults,
            children: parsedQuery.children,
            childrenAges: parsedQuery.childrenAges,
        });
    }

    getSearchPath(firstLoad = false): string {
        const { selectedCity, selectedListingType } = this.bookingData;
        const { buildSearchPath } = this.queryUtils;

        return buildSearchPath(
            selectedCity.value?.slug || null,
            selectedListingType.value?.slug || null,
            firstLoad
        );
    }
}