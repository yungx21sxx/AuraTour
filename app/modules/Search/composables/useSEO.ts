import type { ISeoPage } from "~/modules/Search/types/response.types";
import { catalogApiService } from "~/modules/Search/services/CatalogApiService";

export interface ISEOState {
  seoPage: ISeoPage | null;
  listingTypeSEOPage: boolean;
  cityListingTypeSEOPage: boolean;
}

export interface ISEOMethods {
  getSeoPage(
    citySlug: string | null,
    typeSlug: string | null,
  ): Promise<ISeoPage>;
  setListingTypeSEOPage(value: boolean): void;
  setCityListingTypeSEOPage(value: boolean): void;
  generateSchemaOrg(breadcrumbs: any[]): any;
  applyMetaTags(): void;
}

export default function useSEO() {
  const seoPage = useState<ISeoPage | null>("seoPage", () => null);
  const listingTypeSEOPage = useState<boolean>(
    "listingTypeSEOPage",
    () => false,
  );
  const cityListingTypeSEOPage = useState<boolean>(
    "cityListingTypeSEOPage",
    () => false,
  );

  const getSeoPage = async (
    citySlug: string | null,
    typeSlug: string | null,
  ): Promise<ISeoPage> => {
    const page = await catalogApiService.fetchSeoPage(citySlug, typeSlug);
    seoPage.value = page;
    return page;
  };

  const setListingTypeSEOPage = (value: boolean) => {
    listingTypeSEOPage.value = value;
  };

  const setCityListingTypeSEOPage = (value: boolean) => {
    cityListingTypeSEOPage.value = value;
  };

  const generateSchemaOrg = (breadcrumbs: any[]) => {
    if (!seoPage.value) return null;

    return {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: seoPage.value.title,
      description: seoPage.value.description,
      url: `https://aura-tour-abkhazia.ru${seoPage.value.path}`,
      image: seoPage.value.photoUrl,
      lastReviewed: seoPage.value.lastModified,
      isPartOf: {
        "@type": "WebSite",
        name: "Аура Тур Абхазия",
        url: "https://aura-tour-abkhazia.ru/",
      },
      breadcrumb: {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((breadcrumb, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: breadcrumb.title,
          item: "https://aura-tour-abkhazia.ru" + breadcrumb.href,
        })),
      },
      about: {
        "@type": "LodgingBusiness",
        name: seoPage.value.title,
        address: seoPage.value.city
          ? {
              "@type": "PostalAddress",
              addressLocality: seoPage.value.city.name,
              addressCountry: "Абхазия",
            }
          : undefined,
      },
    };
  };

  const applyMetaTags = () => {
    if (!seoPage.value) return;

    useSeoMeta({
      title: seoPage.value.title,
      description: seoPage.value.description,
      ogTitle: seoPage.value.title,
      ogDescription: seoPage.value.description,
      ogImage: "https://aura-tour-abkhazia.ru" + seoPage.value.photoUrl,
    });
  };

  const applySchemaOrg = (breadcrumbs: any[]) => {
    const schema = generateSchemaOrg(breadcrumbs);
    if (!schema) return;

    useHead({
      script: [
        {
          type: "application/ld+json",
          innerHTML: JSON.stringify(schema),
        },
      ],
    });
  };

  return {
    // State
    seoPage: readonly(seoPage),
    listingTypeSEOPage: readonly(listingTypeSEOPage),
    cityListingTypeSEOPage: readonly(cityListingTypeSEOPage),

    // Methods
    getSeoPage,
    setListingTypeSEOPage,
    setCityListingTypeSEOPage,
    generateSchemaOrg,
    applyMetaTags,
    applySchemaOrg,
  };
}
