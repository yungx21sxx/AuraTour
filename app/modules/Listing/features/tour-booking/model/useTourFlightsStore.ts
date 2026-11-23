import type {
  AleanRoomFlightOption,
  AleanRoomFlightsRequest,
} from '#shared/types/dto/alean-tour-availability.dto';
import type {
  AleanTourFlightListItem,
  AleanTourFlightsFaresResponse,
  AleanTourFlightsListResponse,
  TourFlightFilterOptions,
  TourFlightFilters,
} from '#shared/types/dto/alean-tour-flights.dto';
import { createDefaultTourFlightFilters } from '#shared/types/dto/alean-tour-flights.dto';
import { defineStore } from 'pinia';
import { apiFetch } from '~/common/api/client';

export type TourFlightsSearchParams = AleanRoomFlightsRequest;

export const useTourFlightsStore = defineStore('listing-tour-flights', () => {
  const searchParams = ref<TourFlightsSearchParams | null>(null);
  const filters = ref<TourFlightFilters>(createDefaultTourFlightFilters());
  const filterOptions = ref<TourFlightFilterOptions>({
    departureCarriers: [],
    arrivalCarriers: [],
    departureAirports: [],
    arrivalAirports: [],
    priceMin: 0,
    priceMax: 0,
  });
  const page = ref(1);
  const count = ref(0);
  const pageSize = ref(10);
  const flights = ref<AleanTourFlightListItem[]>([]);
  const loading = ref(false);
  const error = ref(false);

  const hotelName = ref('');
  const roomName = ref('');
  const departCityName = ref('');
  const tourName = ref('');
  const searchToken = ref<string | null>(null);
  const abodeLine = ref<string | null>(null);

  const fares = ref<AleanRoomFlightOption[]>([]);
  const faresItineraryKey = ref<string | null>(null);
  const faresLoading = ref(false);
  const faresError = ref(false);

  let listSeq = 0;
  let faresSeq = 0;

  const pageCount = computed(() => Math.max(1, Math.ceil(count.value / pageSize.value)));

  function applyListResponse(response: AleanTourFlightsListResponse) {
    flights.value = response.flights;
    count.value = response.count;
    page.value = response.page;
    pageSize.value = response.pageSize;
    filterOptions.value = response.filterOptions;
    hotelName.value = response.hotelName;
    roomName.value = response.roomName;
    departCityName.value = response.departCityName;
    tourName.value = response.tourName ?? '';
    searchToken.value = response.searchToken;
    abodeLine.value = response.abodeLine;

    const boundsUnset = filters.value.priceFrom === 0 && filters.value.priceTo === 0;

    if (boundsUnset && response.filterOptions.priceMax > 0) {
      filters.value = {
        ...filters.value,
        priceFrom: response.filterOptions.priceMin,
        priceTo: response.filterOptions.priceMax,
      };
    }
  }

  async function loadList() {
    const params = searchParams.value;

    if (!params) {
      clear();
      return;
    }

    const seq = ++listSeq;
    loading.value = true;
    error.value = false;

    try {
      const response = await apiFetch<AleanTourFlightsListResponse>(
        `/api/alean/tour-flights?page=${page.value}`,
        {
          method: 'POST',
          body: {
            ...params,
            filters: filters.value,
          },
        },
      );

      if (seq !== listSeq) {
        return;
      }

      applyListResponse(response);
    } catch {
      if (seq !== listSeq) {
        return;
      }

      flights.value = [];
      count.value = 0;
      error.value = true;
    } finally {
      if (seq === listSeq) {
        loading.value = false;
      }
    }
  }

  async function setSearchParams(params: TourFlightsSearchParams | null) {
    searchParams.value = params;
    page.value = 1;
    fares.value = [];
    faresItineraryKey.value = null;
    faresError.value = false;

    if (!params) {
      clear();
      return;
    }

    await loadList();
  }

  async function setFilters(next: TourFlightFilters) {
    filters.value = next;
    page.value = 1;
    await loadList();
  }

  async function setPage(next: number) {
    page.value = Math.max(1, next);
    await loadList();
  }

  async function resetFilters() {
    filters.value = createDefaultTourFlightFilters(
      filterOptions.value.priceMin,
      filterOptions.value.priceMax,
    );
    page.value = 1;
    await loadList();
  }

  async function loadFares(itineraryKey: string) {
    const params = searchParams.value;

    if (!params || !itineraryKey) {
      fares.value = [];
      faresItineraryKey.value = null;
      return;
    }

    if (faresItineraryKey.value === itineraryKey && fares.value.length > 0) {
      return;
    }

    const seq = ++faresSeq;
    faresLoading.value = true;
    faresError.value = false;
    faresItineraryKey.value = itineraryKey;

    try {
      const response = await apiFetch<AleanTourFlightsFaresResponse>('/api/alean/tour-flights/fares', {
        method: 'POST',
        body: {
          ...params,
          itineraryKey,
        },
      });

      if (seq !== faresSeq) {
        return;
      }

      fares.value = response.fares;
    } catch {
      if (seq !== faresSeq) {
        return;
      }

      fares.value = [];
      faresError.value = true;
    } finally {
      if (seq === faresSeq) {
        faresLoading.value = false;
      }
    }
  }

  function clear() {
    listSeq += 1;
    faresSeq += 1;
    searchParams.value = null;
    filters.value = createDefaultTourFlightFilters();
    filterOptions.value = {
      departureCarriers: [],
      arrivalCarriers: [],
      departureAirports: [],
      arrivalAirports: [],
      priceMin: 0,
      priceMax: 0,
    };
    page.value = 1;
    count.value = 0;
    pageSize.value = 10;
    flights.value = [];
    loading.value = false;
    error.value = false;
    hotelName.value = '';
    roomName.value = '';
    departCityName.value = '';
    tourName.value = '';
    searchToken.value = null;
    abodeLine.value = null;
    fares.value = [];
    faresItineraryKey.value = null;
    faresLoading.value = false;
    faresError.value = false;
  }

  return {
    searchParams,
    filters,
    filterOptions,
    page,
    count,
    pageSize,
    pageCount,
    flights,
    loading,
    error,
    hotelName,
    roomName,
    departCityName,
    tourName,
    searchToken,
    abodeLine,
    fares,
    faresItineraryKey,
    faresLoading,
    faresError,
    setSearchParams,
    setFilters,
    setPage,
    resetFilters,
    loadList,
    loadFares,
    clear,
  };
});
