<script setup lang="ts">
  import { mdiCloseCircle, mdiMapOutline } from '@mdi/js';
  import ListingItemSceleton from '~/modules/Listing/components/shared/ListingItemSceleton.vue';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';
  import ListingItemCatalog from '~/modules/Listing/components/shared/ListingItemCatalog.vue';
  import useCatalog from '~/modules/Search/composables/useCatalog';
  import useMapCatalog from '~/modules/Search/composables/useMapCatalog';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import useAdmin from '~/modules/Auth/composables/useAdmin';
  import { getSortOptions } from '~/modules/Search/constants/sortOptions';
  import { VueYandexMaps } from 'vue-yandex-maps';
  import ChosenFiltersChips from '~/modules/Search/components/filters/ChosenFiltersChips.vue';
  import useFilters from '~/modules/Search/composables/useFilters';

  const {
    listingsList,
    listingsCount,
    sortBy,
    selectedManagerId,
    isLoading,
    isFiltering,
    debouncedRefreshListingList,
    hasMore,
    loadListings,
    fetchCatalog,
    loadingError,
    currentPage,
    listingsCountText,
  } = useCatalog();

  const authUser = useAuthUser();

  const isAdmin = useAdmin();
  const { isAnyFilterSelected, resetFilters } = useFilters();

  const { data: managers } = await useFetch('/api/users/load-managers');

  const sortSelect = computed(() => getSortOptions(isAdmin));

  watch([sortBy, selectedManagerId], async () => {
    isFiltering.value = true;
    debouncedRefreshListingList();
  });

  const observer = ref(null);
  let intersectionObserver: IntersectionObserver;

  onMounted(() => {
    // Инициализируем IntersectionObserver
    intersectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          loadListings();
        }
      });
    });

    // Наблюдаем за элементом, если он доступен
    if (observer.value) {
      intersectionObserver.observe(observer.value);
    }
  });

  // Отслеживаем изменения в observer.value
  watch(
    observer,
    (newVal, oldVal) => {
      // Прекращаем наблюдение за старым элементом
      if (oldVal) {
        intersectionObserver.unobserve(oldVal);
      }
      // Наблюдаем за новым элементом
      if (newVal) {
        intersectionObserver.observe(newVal);
      }
    },
    { flush: 'post' }, // Обеспечиваем, что DOM обновлен перед запуском наблюдателя
  );

  onBeforeUnmount(() => {
    // Очищаем наблюдатель
    if (intersectionObserver && observer.value) {
      intersectionObserver.unobserve(observer.value);
    }
  });

  const { mapCatalogIsOpen, mapModalIsOpen } = useMapCatalog();

  function onFiltersReset() {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    resetFilters();
  }
</script>

<template>
  <div class="catalog__content">
    <ChosenFiltersChips v-if="isAnyFilterSelected" class="mb-4" />
    <div v-if="listingsCount > 0">
      <div class="catalog__filters">
        <div id="listings" class="catalog__title">
          {{ listingsCountText }}
        </div>
        <VSelect
          v-model="sortBy"
          hide-details
          class="catalog__select"
          :items="sortSelect"
          item-title="text"
          density="compact"
          variant="outlined"
        />
      </div>
      <v-select
        v-if="isAdmin"
        v-model="selectedManagerId"
        clearable
        :items="managers"
        item-title="fullName"
        item-value="id"
        label="Администратор"
      />

      <div
        class="map__btn-mobile"
        style="
          background-size: cover;
          background: url('/map.png') center no-repeat;
          border-radius: 16px;
          padding: 45px 32px;
          margin-bottom: 24px;
        "
      >
        <v-btn
          :prepend-icon="mdiMapOutline"
          color="tertiaryContainer"
          block
          @click="mapModalIsOpen = true"
          >Показать на карте
        </v-btn>
      </div>

      <div v-if="isFiltering">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-10">
          <ListingItemSceleton v-for="n in 5" :key="n" />
        </div>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-x-6 md:gap-y-10 gap-y-8">
        <ListingItemCatalog
          v-for="listing in listingsList"
          :key="listing.id"
          itemtype="https://schema.org/LodgingBusiness"
          :listing="listing"
          :modal="true"
        />
      </div>
      <div v-if="hasMore && !isFiltering && !loadingError" class="loading-indicator">
        <v-progress-circular color="#7059FF" indeterminate></v-progress-circular>
      </div>
      <div
        v-if="hasMore && !isFiltering && !isLoading && !loadingError"
        ref="observer"
        class="observer"
      ></div>
      <v-alert v-if="loadingError" type="error" title="Ошибка загрузки каталога!" />
      <!-- Элемент-наблюдатель для Intersection Observer -->

      <!-- Сообщение об окончании списка -->
      <div v-else-if="!hasMore && !isFiltering" class="mt-8">
        <v-alert
          v-if="isAnyFilterSelected && listingsCount < 10"
          type="warning"
          color="secondaryContainer"
          title="У вас есть активные фильтры!"
          text="Попробуйте сбросить их, чтобы увидеть все объекты."
        >
          <div class="mt-4">
            <v-btn color="onSecondaryContainer" @click="onFiltersReset">Сбросить фильтры</v-btn>
          </div>
        </v-alert>
        <v-alert v-else title="Объекты закончились" type="success"></v-alert>
      </div>
    </div>
    <v-alert
      v-else
      type="warning"
      color="secondaryContainer"
      title="У вас есть активные фильтры!"
      text="Попробуйте сбросить их, чтобы увидеть все объекты."
    >
      <div class="mt-4">
        <v-btn color="onSecondaryContainer" @click="onFiltersReset">Сбросить фильтры</v-btn>
      </div>
    </v-alert>
  </div>
</template>

<style scoped lang="scss">
  .observer {
    height: 30px;
  }

  .map {
    display: flex;
    //background: #F1F3F9;
    border-radius: 16px;
    padding: 16px;
    gap: 16px;
    margin-bottom: 16px;

    img {
      height: 125px;
      width: auto;
    }

    &__btn-mobile {
      display: none;
      max-width: 400px;
    }

    @media screen and (max-width: 500px) {
      padding: 16px;
      display: none;
      &__btn-mobile {
        display: flex;
      }
      p {
        font-size: 14px;
      }
    }
  }

  .loading-indicator {
    display: flex;
    justify-content: center;
    margin-top: 24px;
  }

  .catalog {
    &__filters {
      display: flex;
      justify-content: space-between;
      margin-bottom: 16px;
      width: 100%;
      align-items: center;
    }

    &__title {
      font-size: 20px;
      font-weight: 500;
      @apply text-md3-onSurfaceVariant;
    }

    &__select {
      display: inline-block;
      max-width: 250px;
    }

    @media screen and (max-width: 950px) {
      &__sidebar {
        display: none;
      }
    }

    @media screen and (max-width: 600px) {
      &__filters {
        display: block !important;
        margin-bottom: 0 !important;
      }
      &__title {
        font-size: 18px;
      }
      &__select {
        max-width: 500px !important;
        width: 100%;
        margin-top: 16px;
        margin-bottom: 16px;
      }
      h3 {
        font-weight: 600;
        font-size: 16px;
      }
    }
    @media screen and (max-width: 450px) {
      &__filters {
        margin-top: 8px;
      }
    }
  }
</style>
