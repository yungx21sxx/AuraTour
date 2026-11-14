import { apiFetch } from '~/common/api/client';
import type {
  ICitySearchItem,
  IListingTypeSearchItem,
  ISearchInitResponse,
} from '#shared/types/response/search.response';

interface IPopularCityWithPhoto extends ICitySearchItem {
  photo: string;
}

type IPopularCityBase = {
  cityName: string;
  photo: string;
};

const popularCitiesWithPhotoList = [
  { cityName: 'Гагра', photo: '/popular/gagra.jpg' },
  { cityName: 'Пицунда', photo: '/popular/picunda.jpg' },
  { cityName: 'Цандрипш', photo: '/popular/can.jpg' },
  { cityName: 'Гудаута', photo: '/popular/gudauta.jpg' },
  { cityName: 'Новый Афон', photo: '/popular/afon.jpg' },
  { cityName: 'Сухум', photo: '/popular/suhum.jpg' },
] satisfies IPopularCityBase[];

const EMPTY_SEARCH_DATA: ISearchInitResponse = {
  cities: [],
  listingTypes: [],
};

function mergeCityData(
  popularCities: IPopularCityBase[],
  cityData: ICitySearchItem[],
): IPopularCityWithPhoto[] {
  return popularCities.flatMap((city) => {
    const matchedCity = cityData.find((data) => data.cityName === city.cityName);

    return matchedCity ? [{ ...city, ...matchedCity }] : [];
  });
}

export default () => {
  const searchQuery = useQuery<ISearchInitResponse>({
    key: () => ['search', 'init'],
    query: () => apiFetch<ISearchInitResponse>('/api/search/init'),
    placeholderData: EMPTY_SEARCH_DATA,
    staleTime: 1000 * 60 * 10,
  });

  const searchData = computed(() => searchQuery.data.value ?? EMPTY_SEARCH_DATA);
  const cities = computed(() => searchData.value.cities);
  const listingTypes = computed(() => searchData.value.listingTypes);
  const popularCitiesWithPhoto = computed(() =>
    mergeCityData(popularCitiesWithPhotoList, cities.value),
  );

  async function loadSearchData() {
    const state = await searchQuery.refresh(true);

    return state.data ?? EMPTY_SEARCH_DATA;
  }

  const getCityBySlug = (slug: string | null): ICitySearchItem | null => {
    if (!slug) return null;

    const searchedCity = cities.value.find((data: ICitySearchItem) => data.slug === slug);

    return searchedCity || null;
  };

  const getListingTypeBySlug = (slug: string): IListingTypeSearchItem | null => {
    const searchedType = listingTypes.value.find(
      (data: IListingTypeSearchItem) => data.slug === slug,
    );

    if (!searchedType) return null;

    return searchedType;
  };

  return {
    searchData,
    cities,
    listingTypes,
    popularCitiesWithPhoto,
    error: searchQuery.error,
    isLoading: searchQuery.isLoading,
    isPending: searchQuery.isPending,
    status: searchQuery.status,
    loadSearchData,
    getCityBySlug,
    getListingTypeBySlug,
  };
};
