import useCatalog from '~/modules/Search/composables/useCatalog';
import useSearch from '~/modules/Booking/composables/useSearch';

export default function useCatalogSEO() {
  const { seoPage } = useCatalog();
  const { searchData } = useSearch();

  const route = useRoute();
  const citySlug = computed(() => (route.params.citySlug as string) || null);

  const cityName = computed(
    () => searchData.value.cities.find((city) => city.slug === citySlug.value)?.cityName,
  );

  const breadcrumbs = computed(() => {
    if (seoPage.value) {
      const crumbs = [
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

    return [
      {
        title: 'Главная',
        disabled: false,
        href: '/',
      },
      {
        title: 'Выбрать жилье',
        disabled: true,
        href: '',
      },
    ];
  });

  const applySeo = () => {
    if (!seoPage.value) return;

    useSeoMeta({
      title: seoPage.value.title,
      description: seoPage.value.description,
      ogTitle: seoPage.value.title,
      ogDescription: seoPage.value.description,
      ogImage: 'https://aura-tour-abkhazia.ru' + seoPage.value.photoUrl,
    });

    const schemaOrg = {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      name: seoPage.value.title,
      description: seoPage.value.description,
      url: `https://aura-tour-abkhazia.ru${seoPage.value.path}`,
      lastReviewed: seoPage.value.lastModified,
      isPartOf: {
        '@type': 'WebSite',
        name: 'Аура Тур Абхазия',
        url: 'https://aura-tour-abkhazia.ru/',
      },
      breadcrumb: {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbs.value.map((breadcrumb, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: breadcrumb.title,
          item: 'https://aura-tour-abkhazia.ru' + breadcrumb.href,
        })),
      },
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+7 (940) 997-67-02',
        contactType: 'customer service',
        email: 'lana.2015lana@mail.ru',
        availableLanguage: ['Russian'],
      },
      makesOffer: [
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Авторские туры по Абхазии',
            description:
              'Полностью организуем ваш отдых: от встречи в аэропорту до проживания и экскурсий. Подпишитесь на наш Телеграм-канал, чтобы первыми узнавать о новых турах и предложениях.',
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Трансферы',
            description:
              'Организация трансферов из Адлера и Сочи, а также передвижение по Абхазии.',
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Персональный подбор жилья',
            description:
              'Индивидуальный подбор квартир, гостевых домов и отелей в Абхазии под бюджет и цели поездки.',
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Экскурсии по Абхазии',
            description:
              'Индивидуальные и групповые экскурсии по природным и культурным достопримечательностям Абхазии.',
          },
        },
        {
          '@type': 'Offer',
          itemOffered: {
            '@type': 'Service',
            name: 'Трансферы',
            description:
              'Организация трансферов из Адлера и Сочи, а также передвижение по Абхазии.',
          },
        },
      ],
      sameAs: [
        'https://www.instagram.com/aura_tur_abkhazia',
        'https://vk.com/aura_tourr',
        'https://t.me/laura_tour',
      ],
      about: {
        '@type': 'LodgingBusiness',
        name: seoPage.value.title,
        address: seoPage.value.city
          ? {
              '@type': 'PostalAddress',
              addressLocality: seoPage.value.city.name,
              addressCountry: 'Абхазия',
            }
          : undefined,
      },
    };

    useHead({
      script: [
        {
          type: 'application/ld+json',
          innerHTML: JSON.stringify(schemaOrg),
        },
      ],
    });
  };

  watchEffect(() => {
    if (seoPage.value) {
      applySeo();
    }
  });

  return {
    seoPage,
    breadcrumbs,
    cityName,
    applySeo,
  };
}
