import useSeoStore from '~/modules/Search/stores/useSeoStore';
import useSearch from '~/modules/Booking/composables/useSearch';
import { SEO_LISTING_TYPES } from '~/modules/Search/constants/listingTypes';

type BreadcrumbItem = {
  title: string;
  disabled: boolean;
  href: string;
};

export default function useSeoBreadcrumbs() {
  const { seoPage } = useSeoStore();
  const { searchData } = useSearch();

  const route = useRoute();
  const citySlug = computed(() => (route.params.citySlug as string) || null);
  const typeSlug = computed(() => (route.params.typeSlug as string) || null);

  const cityName = computed(
    () => searchData.value.cities.find((city) => city.slug === citySlug.value)?.cityName,
  );

  const listingTypeName = computed(
    () => SEO_LISTING_TYPES.find((type) => type.slug === typeSlug.value)?.name,
  );

  const breadcrumbs = computed<BreadcrumbItem[]>(() => {
    if (seoPage.value) {
      const crumbs: BreadcrumbItem[] = [
        {
          title: 'Поиск',
          disabled: false,
          href: '/search',
        },
      ];

      if (seoPage.value.ListingType) {
        if (seoPage.value.city) {
          crumbs.push({
            title: seoPage.value.city.name,
            disabled: false,
            href: `/search/city/${seoPage.value.city.slug}`,
          });
          crumbs.push({
            title: seoPage.value.ListingType.name,
            disabled: true,
            href: `/search/city/${seoPage.value.city.slug}/${seoPage.value.ListingType.value}`,
          });
        } else {
          crumbs.push({
            title: seoPage.value.ListingType.name,
            disabled: true,
            href: `/search/type/${seoPage.value.ListingType.value}`,
          });
        }

        return crumbs;
      }

      if (seoPage.value.city) {
        crumbs.push({
          title: seoPage.value.city.name,
          disabled: true,
          href: `/search/city/${seoPage.value.city.slug}`,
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
