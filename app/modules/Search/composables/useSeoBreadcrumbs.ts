import useSearch from '~/common/stores/useSearchInitData';
import { useSearchStore } from '~/modules/Search/stores/useSearchStore';
import { getSearchPlaceNames } from '~/modules/Search/utils/getSearchPlaceNames';

type BreadcrumbItem = {
  title: string;
  disabled: boolean;
  href: string;
};

export default function useSeoBreadcrumbs() {
  const search = useSearchStore();
  const { getCityBySlug } = useSearch();

  const route = useRoute();
  const citySlug = computed(() => (route.params.citySlug as string) || null);
  const typeSlug = computed(() => (route.params.typeSlug as string) || null);
  const placeNames = computed(() =>
    getSearchPlaceNames(citySlug.value, typeSlug.value, getCityBySlug),
  );
  const cityName = computed(() => placeNames.value.cityName);
  const listingTypeName = computed(() => placeNames.value.typeName);

  const breadcrumbs = computed<BreadcrumbItem[]>(() => {
    const seoPage = search.seoPage;

    if (seoPage) {
      const crumbs: BreadcrumbItem[] = [
        {
          title: 'Поиск',
          disabled: false,
          href: '/search',
        },
      ];

      if (seoPage.ListingType) {
        if (seoPage.city) {
          crumbs.push({
            title: seoPage.city.name,
            disabled: false,
            href: `/search/city/${seoPage.city.slug}`,
          });
          crumbs.push({
            title: seoPage.ListingType.name,
            disabled: true,
            href: `/search/city/${seoPage.city.slug}/${seoPage.ListingType.value}`,
          });
        } else {
          crumbs.push({
            title: seoPage.ListingType.name,
            disabled: true,
            href: `/search/type/${seoPage.ListingType.value}`,
          });
        }

        return crumbs;
      }

      if (seoPage.city) {
        crumbs.push({
          title: seoPage.city.name,
          disabled: true,
          href: `/search/city/${seoPage.city.slug}`,
        });
      }

      return crumbs;
    }

    const crumbs: BreadcrumbItem[] = [
      {
        title: 'Главная',
        disabled: false,
        href: '/',
      },
      {
        title: 'Поиск',
        disabled: !citySlug.value && !typeSlug.value,
        href: '/search',
      },
    ];

    if (citySlug.value && cityName.value) {
      crumbs.push({
        title: cityName.value,
        disabled: !typeSlug.value,
        href: `/search/city/${citySlug.value}`,
      });
    }

    if (typeSlug.value && listingTypeName.value) {
      const href = citySlug.value
        ? `/search/city/${citySlug.value}/${typeSlug.value}`
        : `/search/type/${typeSlug.value}`;

      crumbs.push({
        title: listingTypeName.value,
        disabled: true,
        href,
      });
    }

    return crumbs;
  });

  return {
    breadcrumbs,
    cityName,
  };
}
