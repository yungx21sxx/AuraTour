import type { TSearchType } from "~/modules/Search/types/search.types";
import type { ISeoPage } from "~/modules/Search/types/response.types";
import useSEO from "~/modules/Search/composables/useSEO";
import useSearch from "~/modules/Booking/composables/useSearch";

export interface ISearchPageSEOState {
  isDefaultSEO: boolean;
  currentSEOType: TSearchType | null;
  breadcrumbs: any[];
}

export interface ISearchPageSEOMethods {
  setupPageSEO(
    searchType: TSearchType,
    citySlug: string | null,
    typeSlug: string | null,
  ): Promise<void>;
  buildBreadcrumbs(citySlug: string | null, typeSlug: string | null): any[];
  applyDefaultSEO(searchType: TSearchType, cityName?: string): void;
  applySEOPageData(seoPage: ISeoPage): void;
  getPageTitle(
    searchType: TSearchType,
    cityName?: string,
    typeName?: string,
  ): string;
  getPageDescription(
    searchType: TSearchType,
    cityName?: string,
    typeName?: string,
  ): string;
}

export default function useSearchPageSEO() {
  // State management
  const isDefaultSEO = useState<boolean>(
    "search-page-default-seo",
    () => false,
  );
  const currentSEOType = useState<TSearchType | null>(
    "search-page-seo-type",
    () => null,
  );
  const breadcrumbs = useState<any[]>("search-page-breadcrumbs", () => []);

  // Dependencies
  const seo = useSEO();
  const { searchData } = useSearch();

  // SEO Data Templates
  const SEO_TEMPLATES = {
    ALL: {
      title: "Поиск жилья в Абхазии — все объекты для отдыха у моря",
      description:
        "Ищете жилье в Абхазии? Мы предлагаем широкий выбор квартир, домов, гостевых домов и отелей. Удобный поиск по цене, локации и удобствам. Бронируйте с гарантией лучшей цены!",
    },
    "CITY-ONLY": {
      title: (cityName: string) => `${cityName} 2025 | Жилье посуточно у моря`,
      description: (cityName: string) =>
        `${cityName} 2025, жилье посуточно. Квартиры посуточно, гостиницы, гостевые дома. Персональный подбор жилья, трансферы и экскурсии. Цены от 1 000₽/сутки!`,
    },
    "CITY-LISTING-TYPE": {
      title: (cityName: string, typeName: string) =>
        `${typeName} в ${cityName} 2025 | Бронирование`,
      description: (cityName: string, typeName: string) =>
        `${typeName} в ${cityName} по лучшим ценам. Широкий выбор, фото, отзывы. Бронируйте онлайн с гарантией лучшей цены!`,
    },
    "LISTING-TYPE-ONLY": {
      title: (typeName: string) => `${typeName} в Абхазии 2025 | Каталог жилья`,
      description: (typeName: string) =>
        `Большой выбор ${typeName.toLowerCase()} в Абхазии. Сравните цены, посмотрите фото, читайте отзывы. Бронируйте с гарантией лучшей цены!`,
    },
  } as const;

  async function setupPageSEO(
    searchType: TSearchType,
    citySlug: string | null,
    typeSlug: string | null,
  ): Promise<{ title: string; description: string; schema: any } | null> {
    try {
      currentSEOType.value = searchType;

      // Build breadcrumbs
      breadcrumbs.value = buildBreadcrumbs(citySlug, typeSlug);

      // Try to get SEO page data first
      if (typeSlug || citySlug) {
        const seoPage = await seo.getSeoPage(citySlug, typeSlug);
        if (seoPage) {
          applySEOPageData(seoPage);
          isDefaultSEO.value = false;
          return null; // SEO page handles its own meta
        }
      }

      // Apply default SEO if no SEO page found
      const cityName = getCityName(citySlug);
      const typeName = getTypeName(typeSlug);

      const seoData = applyDefaultSEO(searchType, cityName, typeName);
      isDefaultSEO.value = true;
      return seoData;
    } catch (error) {
      console.error("Ошибка при настройке SEO:", error);
      // Fallback to basic SEO
      const seoData = applyDefaultSEO(searchType);
      isDefaultSEO.value = true;
      return seoData;
    }
  }

  function buildBreadcrumbs(
    citySlug: string | null,
    typeSlug: string | null,
  ): any[] {
    const crumbs = [
      {
        title: "Главная",
        disabled: false,
        href: "/",
      },
      {
        title: "Поиск",
        disabled: false,
        href: "/search",
      },
    ];

    // Add city breadcrumb
    if (citySlug) {
      const city = searchData.value.cities.find(
        (city) => city.slug === citySlug,
      );
      if (city) {
        crumbs.push({
          title: city.cityName,
          disabled: typeSlug ? false : true,
          href: `/search/city/${citySlug}`,
        });
      }
    }

    // Add type breadcrumb
    if (typeSlug) {
      const type = getTypeBySlug(typeSlug);
      if (type) {
        const href = citySlug
          ? `/search/city/${citySlug}/${typeSlug}`
          : `/search/type/${typeSlug}`;

        crumbs.push({
          title: type.name,
          disabled: true,
          href,
        });
      }
    }

    return crumbs;
  }

  function applySEOPageData(seoPageData: ISeoPage): void {
    // SEO page data is handled by the SEO composable internally
    // No need to apply anything here as it's done within the composable
  }

  function applyDefaultSEO(
    searchType: TSearchType,
    cityName?: string,
    typeName?: string,
  ): { title: string; description: string; schema: any } {
    const title = getPageTitle(searchType, cityName, typeName);
    const description = getPageDescription(searchType, cityName, typeName);

    // Return data for external application
    const schema = {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: title,
      description: description,
      url: getCanonicalUrl(),
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.value.map((breadcrumb, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: breadcrumb.title,
          item: "https://aura-tour-abkhazia.ru" + breadcrumb.href,
        })),
      },
    };

    return { title, description, schema };
  }

  function getPageTitle(
    searchType: TSearchType,
    cityName?: string,
    typeName?: string,
  ): string {
    switch (searchType) {
      case "ALL":
        return SEO_TEMPLATES.ALL.title;

      case "CITY-ONLY":
        if (
          cityName &&
          typeof SEO_TEMPLATES["CITY-ONLY"].title === "function"
        ) {
          return SEO_TEMPLATES["CITY-ONLY"].title(cityName);
        }
        return SEO_TEMPLATES.ALL.title;

      case "CITY-LISTING-TYPE":
        if (
          cityName &&
          typeName &&
          typeof SEO_TEMPLATES["CITY-LISTING-TYPE"].title === "function"
        ) {
          return SEO_TEMPLATES["CITY-LISTING-TYPE"].title(cityName, typeName);
        }
        return cityName ? `Жилье в ${cityName}` : SEO_TEMPLATES.ALL.title;

      case "LISTING-TYPE-ONLY":
        if (
          typeName &&
          typeof SEO_TEMPLATES["LISTING-TYPE-ONLY"].title === "function"
        ) {
          return SEO_TEMPLATES["LISTING-TYPE-ONLY"].title(typeName);
        }
        return SEO_TEMPLATES.ALL.title;

      default:
        return SEO_TEMPLATES.ALL.title;
    }
  }

  function getPageDescription(
    searchType: TSearchType,
    cityName?: string,
    typeName?: string,
  ): string {
    switch (searchType) {
      case "ALL":
        return SEO_TEMPLATES.ALL.description;

      case "CITY-ONLY":
        if (
          cityName &&
          typeof SEO_TEMPLATES["CITY-ONLY"].description === "function"
        ) {
          return SEO_TEMPLATES["CITY-ONLY"].description(cityName);
        }
        return SEO_TEMPLATES.ALL.description;

      case "CITY-LISTING-TYPE":
        if (
          cityName &&
          typeName &&
          typeof SEO_TEMPLATES["CITY-LISTING-TYPE"].description === "function"
        ) {
          return SEO_TEMPLATES["CITY-LISTING-TYPE"].description(
            cityName,
            typeName,
          );
        }
        return cityName
          ? `Жилье в ${cityName} по выгодным ценам`
          : SEO_TEMPLATES.ALL.description;

      case "LISTING-TYPE-ONLY":
        if (
          typeName &&
          typeof SEO_TEMPLATES["LISTING-TYPE-ONLY"].description === "function"
        ) {
          return SEO_TEMPLATES["LISTING-TYPE-ONLY"].description(typeName);
        }
        return SEO_TEMPLATES.ALL.description;

      default:
        return SEO_TEMPLATES.ALL.description;
    }
  }

  // Helper functions
  function getCityName(citySlug: string | null): string | undefined {
    if (!citySlug) return undefined;
    return searchData.value.cities.find((city) => city.slug === citySlug)
      ?.cityName;
  }

  function getTypeName(typeSlug: string | null): string | undefined {
    if (!typeSlug) return undefined;
    const type = getTypeBySlug(typeSlug);
    return type?.name;
  }

  function getTypeBySlug(typeSlug: string) {
    // This should ideally come from a types service/composable
    const types = [
      { slug: "flat", name: "Квартиры, апартаменты" },
      { slug: "guest-house", name: "Гостевые дома" },
      { slug: "cottages", name: "Коттеджи" },
      { slug: "house", name: "Дома под ключ" },
      { slug: "villa", name: "Виллы" },
      { slug: "hotels", name: "Гостиницы и отели" },
    ];
    return types.find((type) => type.slug === typeSlug);
  }

  function getCanonicalUrl(): string {
    if (typeof window !== "undefined") {
      return window.location.href;
    }
    return "https://aura-tour-abkhazia.ru";
  }

  // Computed properties
  const hasSEOPage = computed(() => seo.seoPage.value !== null);
  const currentTitle = computed(() => {
    if (hasSEOPage.value) {
      return seo.seoPage.value?.title || "";
    }
    return "Поиск жилья в Абхазии";
  });

  // Helper to apply meta tags in setup context
  function applyMetaInSetup(seoData: {
    title: string;
    description: string;
    schema: any;
  }) {
    useSeoMeta({
      title: seoData.title,
      description: seoData.description,
      ogTitle: seoData.title,
      ogDescription: seoData.description,
    });

    useHead({
      script: [
        {
          type: "application/ld+json",
          innerHTML: JSON.stringify(seoData.schema),
        },
      ],
    });
  }

  return {
    // State
    isDefaultSEO: readonly(isDefaultSEO),
    currentSEOType: readonly(currentSEOType),
    breadcrumbs: readonly(breadcrumbs),

    // Computed
    hasSEOPage,
    currentTitle,

    // Methods
    setupPageSEO,
    buildBreadcrumbs,
    applyDefaultSEO,
    applySEOPageData,
    getPageTitle,
    getPageDescription,
    applyMetaInSetup,
  };
}
