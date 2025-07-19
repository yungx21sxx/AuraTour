<script setup lang="ts">
import useCatalog from "~/modules/Search/composables/useCatalog";
import MenuMain from "~/modules/Menu/components/MenuMain.vue";
import FilterFormBookingInfo from "~/modules/Search/components/filters/FilterFormBookingInfo.vue";
import useFilters from "~/modules/Search/composables/useFilters";

const { seoPage } = useCatalog();
const { chosenFilters, filtersInitData } = useFilters();


const breadcrumbs = computed(() => {
    if (!seoPage.value) return [];

    const crumbs = [
        {
            title: "Поиск",
            disabled: false,
            href: "/search",
        },
    ];

    // Если есть город, добавляем крошку для города
    if (seoPage.value.city) {
        crumbs.push({
            title: seoPage.value.city.name,
            disabled: true,
            href: `/search/city/${seoPage.value.city.slug}`,
        });
    }

    // Если есть тип жилья, добавляем крошку для него
    if (seoPage.value.ListingType) {
        // Если есть и город, и тип жилья, добавляем крошку с обоими параметрами
        if (seoPage.value.city) {
            crumbs.push({
                title: seoPage.value.ListingType.name,
                disabled: true,
                href: `/search/city/${seoPage.value.city.slug}/${seoPage.value.ListingType.value}`,
            });
        } else {
            // Если есть только тип жилья, добавляем крошку без города
            crumbs.push({
                title: seoPage.value.ListingType.name,
                disabled: true,
                href: `/search/type/${seoPage.value.ListingType.value}`,
            });
        }
    }

    return crumbs;
});

// Применяем SEO только если есть seoPage
if (seoPage.value) {
    useSeoMeta({
        title: seoPage.value.title,
        description: seoPage.value.description,
        ogTitle: seoPage.value.title,
        ogDescription: seoPage.value.description,
        ogImage: "https://aura-tour-abkhazia.ru" + seoPage.value.photoUrl,
    });

    const schemaOrg = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: seoPage.value.title,
        description: seoPage.value.description,
        url: `https://aura-tour-abkhazia.ru${seoPage.value.path}`,
        lastReviewed: seoPage.value.lastModified,
        isPartOf: {
            "@type": "WebSite",
            name: "Аура Тур Абхазия",
            url: "https://aura-tour-abkhazia.ru/",
        },
        breadcrumb: {
            "@type": "BreadcrumbList",
            itemListElement: breadcrumbs.value.map((breadcrumb, index) => ({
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

    useHead({
        script: [
            {
                type: "application/ld+json",
                innerHTML: JSON.stringify(schemaOrg),
            },
        ],
    });
}
</script>

<template>
    <header v-if="seoPage" class="header">
        <MenuMain class="header__menu mt-2" />
        <div class="wrapper">
            <v-breadcrumbs :items="breadcrumbs" class="header__breadcrumbs" />
            <h1 class="header__title mb-4">{{ seoPage.smallTitle }}</h1>
          <p class="seo-text">
            {{ seoPage.description }}
          </p>
            <FilterFormBookingInfo class="header__form" />
            <div class="header__types">
                <v-chip-group
                    show-arrow
                    multiple
                    base-color="primary"
                    v-model="chosenFilters.housingTypesId"
                >
                    <v-chip
                        variant="outlined"
                        v-for="type of filtersInitData.housingTypes
                            .filter((type) => type.count > 0)
                            .sort((a, b) => b.count - a.count)"
                        :value="type.id"
                        :key="type.id"
                        :text="type.name"
                        filter
                    ></v-chip>
                </v-chip-group>
            </div>
        </div>
    </header>
</template>

<style scoped lang="scss">
.seo-text {
  @apply mb-8 max-md:text-sm pl-4 text-md3-onSecondaryContainer leading-relaxed;
  border-left: 4px solid rgba(var(--v-theme-primary), .8);
}

.header {
    display: flex;
    flex-direction: column;
    justify-content: center;

    &__types {
        margin-top: 16px;
    }

    &__breadcrumbs {
        margin-bottom: 16px !important;
        margin-top: 32px;
    }

    &__title {
        color: rgb(var(--v-theme-primary));
        font-size: 32px;
    }

    @media screen and (max-width: 950px) {
        &__title {
            font-size: 28px;
        }

        &__breadcrumbs {
            margin-bottom: 16px !important;
            margin-top: 32px;
        }

        &__types {
            margin-top: 16px;
        }
    }

    @media screen and (max-width: 440px) {
        height: fit-content;
        &__title {
            font-size: 28px;
        }
    }
}
</style>
