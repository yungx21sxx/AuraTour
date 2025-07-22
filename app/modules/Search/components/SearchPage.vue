<script setup lang="ts">
import HeaderDesktop from "~/modules/Search/components/HeaderDesktop.vue";
import FilterForm from "~/modules/Search/components/filters/FilterForm.vue";
import FilterFormModal from "~/modules/Search/components/filters/FilterFormModal.vue";
import HeaderSEO from "~/modules/Search/components/HeaderSEO.vue";
import CatalogListingsList from "~/modules/Search/components/CatalogListingsList.vue";
import CatalogListingsMap from "~/modules/Search/components/CatalogListingsMap.vue";
import CatalogListingsMapModal from "~/modules/Search/components/CatalogListingsMapModal.vue";

import type { TSearchType } from "~/modules/Search/types/search.types";
import { mdiMapOutline } from "@mdi/js";

import useSearchPageInit from "~/modules/Search/composables/useSearchPageInit";
import useSearchPageState from "~/modules/Search/composables/useSearchPageState";
import useSearchPageSEO from "~/modules/Search/composables/useSearchPageSEO";
import useCatalog from "~/modules/Search/composables/useCatalog";
import useMapCatalog from "~/modules/Search/composables/useMapCatalog";

// Props
const { searchType = "ALL" } = defineProps<{
    searchType: TSearchType;
}>();

// Composables
const pageInit = useSearchPageInit();
const pageState = useSearchPageState(searchType);
const pageSEO = useSearchPageSEO();
const { mapModalIsOpen } = useMapCatalog();

callOnce(() => pageState.setLoading(true));

const seoData = await pageSEO.setupPageSEO(
    searchType,
    pageInit.citySlug.value,
    pageInit.typeSlug.value,
);

// Apply SEO if we have default SEO data
if (seoData) {
    pageSEO.applyMetaInSetup(seoData);
}

await pageInit.initializeSearchPage(searchType);

// Initialize page on mount
onMounted(async () => {
    try {
        if (pageInit.canLoadData.value) {
            await pageInit.loadInitialData();
        }
    } catch (error) {
        console.error("Ошибка инициализации страницы:", error);
        pageState.setError(
            error instanceof Error
                ? error.message
                : "Произошла ошибка при загрузке страницы",
        );
    } finally {
        pageState.setLoading(false);
    }
});

// Error handling
const hasInitError = computed(
    () => pageInit.initError.value || pageState.error.value,
);

const errorMessage = computed(
    () =>
        pageInit.initError.value ||
        pageState.error.value ||
        "Неизвестная ошибка",
);

// SEO component selection
const HeaderComponent = computed(() =>
    pageSEO.hasSEOPage.value ? HeaderSEO : HeaderDesktop,
);

// Reload function
const reloadPage = () => {
    if (process.client) {
        window.location.reload();
    }
};
</script>

<template>
    <component :is="HeaderComponent" />
    <!-- Loading State -->
    <div v-if="pageState.isLoading.value" class="loading-container">
        <div class="wrapper">
            <div class="loading-content">
                <v-progress-circular color="primary" indeterminate size="64" />
                <p class="mt-4 text-center">Загружаем результаты поиска...</p>
            </div>
        </div>
    </div>

    <!-- Error State -->
    <div v-else-if="hasInitError" class="error-container">
        <div class="wrapper">
            <v-alert
                type="error"
                :title="'Ошибка загрузки'"
                :text="errorMessage"
                class="mb-4"
            />
            <v-btn @click="reloadPage" color="primary">
                Обновить страницу
            </v-btn>
        </div>
    </div>

    <!-- Main Content -->
    <template v-else-if="pageState.canShowContent.value">
        <!-- Header -->

        <!-- Main Layout -->
        <main class="catalog wrapper">
            <!-- Sidebar -->
            <aside class="catalog__sidebar relative">
                <!-- Map Button -->
                <div
                    class="map-button-container"
                    style="
                        background-size: cover;
                        background: url(&quot;/map.png&quot;) center no-repeat;
                        border-radius: 16px;
                        padding: 32px;
                        margin-bottom: 24px;
                    "
                >
                    <v-btn
                        :prepend-icon="mdiMapOutline"
                        color="tertiaryContainer"
                        block
                        @click="mapModalIsOpen = true"
                    >
                        Показать на карте
                    </v-btn>
                </div>

                <!-- Filters -->
                <FilterForm />
            </aside>

            <!-- Content Area -->
            <section class="catalog__content">
                <!-- Map View -->
                <CatalogListingsMap
                    v-if="pageState.isMapView.value"
                    :key="pageState.mapKey.value"
                />

                <!-- List View -->
                <CatalogListingsList v-else />
            </section>
        </main>

        <!-- Modals -->
        <FilterFormModal />
        <CatalogListingsMapModal />
    </template>
</template>

<style scoped lang="scss">
.loading-container {
    min-height: 60vh;
    display: flex;
    align-items: center;
    justify-content: center;

    .loading-content {
        text-align: center;
        padding: 2rem;
    }
}

.error-container {
    min-height: 60vh;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    padding: 2rem 0;
}

.catalog {
    display: grid;
    grid-template-columns: 1fr 3fr;
    gap: 42px;
    margin-top: 32px;
    position: relative;
    overflow: visible;

    &__sidebar {
        position: relative;
        overflow: visible;
        align-self: start;
    }

    &__content {
        min-height: 400px;
    }

    @media screen and (max-width: 950px) {
        margin-top: 24px !important;
        display: block;

        &__sidebar {
            display: none;
        }
    }
}

.map-button-container {
    transition: transform 0.2s ease;

    &:hover {
        transform: translateY(-2px);
    }
}

// Loading and error states responsive design
@media screen and (max-width: 768px) {
    .loading-container,
    .error-container {
        min-height: 50vh;
        padding: 1rem;

        .loading-content {
            padding: 1rem;
        }
    }
}

// Animation for content appearance
.catalog {
    animation: fadeIn 0.3s ease-in-out;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(10px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

// Improved visual hierarchy
.catalog__sidebar {
    .map-button-container {
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
        border: 1px solid rgba(255, 255, 255, 0.8);
    }
}

// Enhanced focus states for accessibility
.map-button-container:focus-within {
    outline: 2px solid var(--v-theme-primary);
    outline-offset: 2px;
}
</style>
