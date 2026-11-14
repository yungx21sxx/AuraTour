import { useDebounce } from '~/common/lib/useDebounce';
import { useBookingQueryUtils } from '~/common/lib/useBookingQueryUtils';
import { useBookingData } from '~/common/stores/useBookingData';
import { BookingService } from '~/common/services/BookingService';
import { useSearchStore } from '~/modules/Search/stores/useSearchStore';
import { cleanObject } from '~/modules/Search/utils/parseFiltersQuery';
import { getSearchRedirectPath } from '~/modules/Search/utils/getSearchRedirectPath';

export default function useSearchBookingSync() {
  const route = useRoute();
  const search = useSearchStore();
  const bookingData = useBookingData();
  const bookingService = new BookingService();
  const { parseBookingRouteQuery } = useBookingQueryUtils();

  const bookingQueryParams = computed(() => bookingService.getBookingQueryLinkParameters());
  const selectedCitySlug = computed(() => bookingData.selectedCity?.slug ?? null);

  function pathParams(newCitySlug?: string | null) {
    return {
      citySlug: (route.params.citySlug as string) || null,
      typeSlug: (route.params.typeSlug as string) || null,
      seoKind: search.seoKind,
      newCitySlug,
    };
  }

  watch(selectedCitySlug, async (newCitySlug, oldCitySlug) => {
    if (!newCitySlug || newCitySlug === oldCitySlug) return;

    await navigateTo(
      {
        path: getSearchRedirectPath(pathParams(newCitySlug)),
        query: cleanObject({
          ...bookingQueryParams.value,
          ...search.filtersDto,
        }),
      },
      { external: true },
    );
  });

  const applyBookingChange = useDebounce(async () => {
    await navigateTo({
      path: getSearchRedirectPath(pathParams()),
      query: cleanObject({
        ...bookingQueryParams.value,
        ...search.filtersDto,
      }),
    });

    const bookingParameters = parseBookingRouteQuery({ ...route.query });
    const citySlug = (route.params.citySlug as string) || null;
    search.setBooking(bookingParameters, citySlug);
    search.scheduleReload();

    if (search.mapOpen) {
      await refreshNuxtData('map-listings-list');
    }
  }, 300);

  watch(
    () => [bookingData.bookingDates, bookingData.peopleCount],
    () => {
      void applyBookingChange();
    },
    { deep: true },
  );
}
