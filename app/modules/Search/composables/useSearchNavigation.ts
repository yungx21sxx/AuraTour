import type { FiltersDTO } from '~/modules/Search/types/dto.types';
import type { LocationQuery } from 'vue-router';

export interface ISearchNavigationState {
  listingTypeSEOPage: boolean;
  cityListingTypeSEOPage: boolean;
}

export interface ISearchNavigationMethods {
  getRedirectPath(newCitySlug?: string | null): string;
  performNavigation(filters: FiltersDTO, bookingQuery: any): Promise<void>;
  buildNavigationQuery(filters: FiltersDTO, bookingQuery: any): any;
}

export default function useSearchNavigation() {
  const route = useRoute();

  const getRedirectPath = (newCitySlug?: string | null): string => {
    const citySlug = route.params.citySlug as string | null;
    const typeSlug = route.params.typeSlug as string | null;

    // Получаем флаги SEO страниц из других composable'ов
    const listingTypeSEOPage = useState<boolean>('listingTypeSEOPage', () => false);
    const cityListingTypeSEOPage = useState<boolean>('cityListingTypeSEOPage', () => false);

    if (listingTypeSEOPage.value) {
      // Мы находимся на SEO-странице типа жилья (/search/type/(listingTypeSlug))
      if (newCitySlug) {
        // Пользователь выбрал город
        return `/search/city/${newCitySlug}`;
      } else {
        // Пользователь изменил тип жилья (добавил или убрал тип)
        return `/search`;
      }
    } else if (cityListingTypeSEOPage.value) {
      // Мы находимся на SEO-странице города и типа жилья (/search/city/(citySlug)/(listingTypeSlug))
      // При любом изменении (дополнительный тип или смена города) редиректим на /search/city/(citySlug)
      if (citySlug) {
        return `/search/city/${citySlug}`;
      } else {
        return `/search`;
      }
    } else if (citySlug && !typeSlug) {
      // Все остальные случаи
      if (newCitySlug) {
        return `/search/city/${newCitySlug}`;
      } else {
        return `/search/city/${citySlug}`;
      }
    } else if (newCitySlug) {
      return `/search/city/${newCitySlug}`;
    } else if (!citySlug && typeSlug) {
      return `/search/type/${typeSlug}`;
    } else {
      return `/search`;
    }
  };

  const buildNavigationQuery = (filters: FiltersDTO, bookingQuery: any): LocationQuery => {
    return {
      ...bookingQuery,
      ...filters,
    };
  };

  function cleanObject<T extends object>(obj: T): Partial<T> {
    const entries = Object.entries(obj) as [keyof T, T[keyof T]][];

    return Object.fromEntries(entries.filter(([_, value]) => value != null)) as Partial<T>;
  }

  const performNavigation = async (filters: FiltersDTO, bookingQuery: any): Promise<void> => {
    const path = getRedirectPath();
    const query = buildNavigationQuery(filters, bookingQuery);

    await navigateTo({
      path,
      query: cleanObject(query),
    });
  };

  const shouldUseExternalNavigation = (): boolean => {
    const listingTypeSEOPage = useState<boolean>('listingTypeSEOPage', () => false);
    const cityListingTypeSEOPage = useState<boolean>('cityListingTypeSEOPage', () => false);

    return listingTypeSEOPage.value || cityListingTypeSEOPage.value;
  };

  return {
    // Methods
    getRedirectPath,
    performNavigation,
    buildNavigationQuery,
    shouldUseExternalNavigation,
  };
}
