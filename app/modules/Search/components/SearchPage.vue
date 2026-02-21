<script setup lang="ts">
  import CatalogHeader from '~/modules/Search/components/CatalogHeader.vue';
  import FilterForm from '~/modules/Search/components/filters/FilterForm.vue';
  import FilterFormModal from '~/modules/Search/components/filters/FilterFormModal.vue';
  import CatalogListingsList from '~/modules/Search/components/CatalogListingsList.vue';
  import CatalogListingsMapModal from '~/modules/Search/components/CatalogListingsMapModal.vue';

  import type { TSearchType } from '~/modules/Search/types/search.types';
  import { mdiMapOutline } from '@mdi/js';

  import useSearchPageInit from '~/modules/Search/composables/useSearchPageInit';
  import useSearchPageState from '~/modules/Search/composables/useSearchPageState';
  import useSearchSeo from '~/modules/Search/composables/useSearchSeo';
  import useSeoBreadcrumbs from '~/modules/Search/composables/useSeoBreadcrumbs';
  import useSchemaOrg from '~/modules/Search/composables/useSchemaOrg';
  import useCatalog from '~/modules/Search/composables/useCatalog';
  import useMapCatalog from '~/modules/Search/composables/useMapCatalog';
  import useFilters from '~/modules/Search/composables/useFilters';

  // Props
  const { searchType = 'ALL' } = defineProps<{
    searchType?: TSearchType;
  }>();

  // Composables
  const pageInit = useSearchPageInit();
  const pageState = useSearchPageState(searchType);
  const searchSeo = useSearchSeo();
  const { breadcrumbs } = useSeoBreadcrumbs();
  const { buildDefaultSchema, buildSeoPageSchema } = useSchemaOrg();
  const { mapModalIsOpen } = useMapCatalog();
  const { listingsCount } = useCatalog();
  const { resetFilters } = useFilters();

  callOnce(() => pageState.setLoading(true));

  await searchSeo.fetchSeoPage(pageInit.citySlug.value, pageInit.typeSlug.value);

  const seoPayload = computed(() =>
    searchSeo.buildSeoPayload({
      searchType,
      citySlug: pageInit.citySlug.value,
      typeSlug: pageInit.typeSlug.value,
    }),
  );

  const schema = computed(() => {
    if (searchSeo.seoPage.value) {
      return buildSeoPageSchema({
        seoPage: searchSeo.seoPage.value,
        breadcrumbs: breadcrumbs.value,
      });
    }

    return buildDefaultSchema({
      title: seoPayload.value.meta.title,
      description: seoPayload.value.meta.description,
      breadcrumbs: breadcrumbs.value,
      canonicalUrl: import.meta.client ? window.location.href : undefined,
    });
  });

  useSeoMeta(seoPayload.value.meta);

  useHead({
    script: [
      {
        type: 'application/ld+json',
        innerHTML: JSON.stringify(schema.value),
      },
    ],
  });

  await pageInit.initializeSearchPage(searchType);

  // Initialize page on mount
  onMounted(async () => {
    try {
      if (pageInit.canLoadData.value && listingsCount.value === 0) {
        await pageInit.loadInitialData();
      }
    } catch (error) {
      console.error('Ошибка инициализации страницы:', error);
      pageState.setError(
        error instanceof Error ? error.message : 'Произошла ошибка при загрузке страницы',
      );
    } finally {
      pageState.setLoading(false);
    }
  });

  // Error handling
  const hasInitError = computed(() => pageInit.initError.value || pageState.error.value);

  const errorMessage = computed(
    () => pageInit.initError.value || pageState.error.value || 'Неизвестная ошибка',
  );

  // Reload function
  const reloadPage = () => {
    if (import.meta.client) {
      window.location.reload();
    }
  };
</script>

<template>
  <CatalogHeader />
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
      <v-alert type="error" :title="'Ошибка загрузки'" :text="errorMessage" class="mb-4" />
      <v-btn color="primary" @click="reloadPage"> Обновить страницу </v-btn>
    </div>
  </div>

  <!-- Main Content -->
  <template v-else-if="pageState.canShowContent">
    <!-- Header -->

    <!-- Main Layout -->
    <main class="catalog wrapper">
      <!-- Sidebar -->
      <aside class="catalog__sidebar relative bg-md3-surfaceBright rounded-xl px-6 pt-4 pb-6">
        <div class="flex justify-between items-center mb-6">
          <h3 class="font-bold">Фильтры</h3>
          <button class="bg-none" @click="resetFilters">Сбросить</button>
        </div>
        <!-- Map Button -->
        <div
          class="map-button-container"
          style="
            background-size: cover;
            background: url('/map.png') center no-repeat;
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
        <!-- List View -->
        <CatalogListingsList />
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
    padding: 2rem 0;
  }

  .catalog {
    display: grid;
    grid-template-columns: 1fr 3fr;
    gap: 42px;
    margin-top: 44px;
    position: relative;
    overflow: visible;

    &__sidebar {
      position: relative;
      overflow: visible;
      align-self: start;
      border: 1px solid rgba(106, 109, 117, 0.3);
    }

    &__content {
      min-height: 400px;
    }

    @media screen and (max-width: 950px) {
      margin-top: 30px !important;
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
