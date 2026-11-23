import type { IHotelSearchItem } from '#shared/types/response/search.response';
import type { LocationQuery } from 'vue-router';
import { useBookingQueryUtils } from '~/common/lib/useBookingQueryUtils';
import { useBookingData } from '~/common/stores/useBookingData';

export function useBookingService() {
  const bookingData = useBookingData();
  const queryUtils = useBookingQueryUtils();

  async function goToCatalog() {
    const {
      searchMode,
      selectedCity,
      selectedDepartCity,
      tourAllAbkhazia,
      selectedListingType,
      selectedHotel,
      bookingDates,
      peopleCount,
    } = storeToRefs(bookingData);

    const { formatBookingQueryForUrl } = queryUtils;
    const stayQuery = formatBookingQueryForUrl(
      bookingDates.value.from,
      bookingDates.value.to,
      peopleCount.value.adults,
      peopleCount.value.children,
      peopleCount.value.childrenAges,
    );

    if (searchMode.value === 'tours') {
      await navigateTo({
        path: '/search/tours',
        query: {
          ...stayQuery,
          ...(selectedDepartCity.value ? { departCityCid: selectedDepartCity.value.cid } : {}),
          ...(!tourAllAbkhazia.value && selectedCity.value?.slug
            ? { citySlug: selectedCity.value.slug }
            : {}),
        },
      });
      return;
    }

    if (selectedHotel.value) {
      await goToHotel(selectedHotel.value);
      return;
    }

    const { buildSearchPath } = queryUtils;

    const path = buildSearchPath(
      selectedCity.value?.slug || null,
      selectedListingType.value?.slug || null,
      true,
    );

    await navigateTo({
      path,
      query: stayQuery,
    });
  }

  async function goToHotel(hotel: IHotelSearchItem) {
    const { bookingDates, peopleCount } = bookingData;
    const { formatBookingQueryForUrl } = queryUtils;

    const query = formatBookingQueryForUrl(
      bookingDates.from,
      bookingDates.to,
      peopleCount.adults,
      peopleCount.children,
      peopleCount.childrenAges,
    );

    const url = hotel.sourceType === 'MANUAL' ? `/listing/${hotel.id}` : `/hotel/${hotel.CID}`;

    await navigateTo({
      path: url,
      query,
    });
  }

  function getBookingQueryLinkParameters() {
    const { bookingDates, peopleCount } = bookingData;
    const { formatBookingQueryForUrl } = queryUtils;

    return formatBookingQueryForUrl(
      bookingDates.from,
      bookingDates.to,
      peopleCount.adults,
      peopleCount.children,
      peopleCount.childrenAges,
    );
  }

  function setBookingFromQuery(query: LocationQuery) {
    const { parseBookingRouteQuery } = queryUtils;
    const { setPeopleCount, setBookingDates } = bookingData;

    const parsedQuery = parseBookingRouteQuery(query);

    setBookingDates(parsedQuery.checkIn, parsedQuery.checkOut);

    setPeopleCount({
      adults: parsedQuery.adults,
      children: parsedQuery.children,
      childrenAges: parsedQuery.childrenAges,
    });
  }

  function getSearchPath(firstLoad = false) {
    const { selectedCity, selectedListingType } = storeToRefs(bookingData);
    const { buildSearchPath } = queryUtils;

    return buildSearchPath(
      selectedCity.value?.slug || null,
      selectedListingType.value?.slug || null,
      firstLoad,
    );
  }

  return {
    goToCatalog,
    goToHotel,
    getBookingQueryLinkParameters,
    setBookingFromQuery,
    getSearchPath,
  };
}
