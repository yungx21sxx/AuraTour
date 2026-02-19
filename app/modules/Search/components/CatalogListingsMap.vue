<script setup lang="ts">
  import type { ListingMapPoint } from '#shared/types/response/listing.response';
  import { mdiChevronLeft } from '@mdi/js';
  import type { LngLatBounds, YMap } from '@yandex/ymaps3-types';
  import type { YMapClusterer } from '@yandex/ymaps3-types/packages/clusterer';
  import {
    initYmaps,
    VueYandexMaps,
    YandexMap,
    YandexMapClusterer,
    YandexMapControls,
    YandexMapDefaultFeaturesLayer,
    YandexMapDefaultSchemeLayer,
    YandexMapMarker,
    YandexMapZoomControl,
  } from 'vue-yandex-maps';
  import ListingItemCatalog from '~/modules/Listing/components/shared/ListingItemCatalog.vue';
  import useCatalog from '~/modules/Search/composables/useCatalog';
  import useMapCatalog from '~/modules/Search/composables/useMapCatalog';
  import type { IListingPreviewResponse } from '~~/types/response.types';

  const { bookingDTO } = useCatalog();

  export interface ListingMapPointFormated {
    id: number[];
    longitude: number;
    latitude: number;
    address: string;
    priceStr: string;
  }

  const { target = 'catalog' } = defineProps<{
    target?: 'modal' | 'catalog';
  }>();
  const map = shallowRef<null | YMap>(null);
  const clusterer = shallowRef<YMapClusterer | null>(null);
  const { fetchMapListingsList, mapCatalogIsOpen } = useMapCatalog();
  const trueBounds = ref<LngLatBounds>([
    [0, 0],
    [0, 0],
  ]);

  const { data: mapListingsList, error: initialError } = await useAsyncData(
    'map-listings-list',
    () => fetchMapListingsList(),
  );
  function groupListingsByAddress(items: ListingMapPoint[]): ListingMapPointFormated[] {
    const map = new Map<string, ListingMapPointFormated>();

    items.forEach((item) => {
      const existingEntry = map.get(item.address);
      const getPriceStr = () => {
        if (!item.isHotelType && item.calculatedPrices) {
          return `${item.calculatedPrices.totalPrice.toLocaleString()} ₽`;
        }
        if (item.isHotelType && item.calculatedPrices) {
          return `от ${item.calculatedPrices.totalPrice.toLocaleString()} ₽`;
        }
        if (item.isHotelType && !item.calculatedPrices) {
          return `от ${item.minPrice?.toLocaleString() ?? 0} ₽`;
        }
        return `${item.minPrice?.toLocaleString() ?? 0} ₽`;
      };
      if (existingEntry) {
        // Если адрес уже есть, добавляем id в массив и обновляем минимальную цену
        existingEntry.id.push(item.id);

        // Определяем минимальную цену среди всех totalPrice (если не null) и minPrice
        const currentMinPrice = Math.min(
          ...existingEntry.id.map((id) => {
            const listing = items.find((i) => i.id === id);
            return listing?.calculatedPrices !== null
              ? listing.calculatedPrices.totalPrice
              : listing?.minPrice;
          }),
        );

        // Обновляем строку с ценой с префиксом "от"
        existingEntry.priceStr = `от ${currentMinPrice.toLocaleString()} ₽`;
      } else {
        // Если это первый объект с данным адресом, добавляем его в Map
        map.set(item.address, {
          id: [item.id],
          longitude: item.longitude,
          latitude: item.latitude,
          address: item.address,
          priceStr: getPriceStr(),
        });
      }
    });

    return Array.from(map.values());
  }

  const groupedListings = ref<ListingMapPoint[]>(
    groupListingsByAddress(mapListingsList.value.points),
  );

  watch(
    mapListingsList,
    () => {
      groupedListings.value = groupListingsByAddress(mapListingsList.value.points);
    },
    { deep: true },
  );

  const listingModal = ref(false);
  const currentListings = ref<IListingPreviewResponse[] | null>(null);
  const listingsLoading = ref(false);

  const openListingModal = async (IDs: number[]) => {
    listingModal.value = true;
    listingsLoading.value = true;
    currentListings.value = await $fetch(`/api/listings/listings-from-point`, {
      method: 'POST',
      body: {
        IDs,
        booking: bookingDTO.value,
      },
    });
    if (currentListings.value) {
      currentListings.value.sort((a, b) => {
        if (a.minPrice && b.minPrice) {
          return a.minPrice - b.minPrice;
        }
        if (a.calculatedPrices && b.calculatedPrices) {
          return a.calculatedPrices.totalPrice - b.calculatedPrices.totalPrice;
        }
      });
    }
    listingsLoading.value = false;
  };

  const mapLoading = ref(true);
  const mapError = ref(false);
  const isYmapsReady = ref(false);

  watch(map, () => {
    mapLoading.value = false;
  });

  watch(
    VueYandexMaps.loadStatus,
    (status) => {
      if (status === 'loaded') {
        mapLoading.value = false;
        isYmapsReady.value = true;
      }
      if (VueYandexMaps.loadError.value || status === 'error') {
        mapError.value = true;
        mapLoading.value = false;
      }
    },
    { deep: true },
  );

  const coords = ref([40.983, 43.003]);

  onMounted(async () => {
    if (!import.meta.client) return;
    try {
      const first = mapListingsList.value?.points?.[0];
      coords.value = first ? [first.longitude, first.latitude] : [40.983, 43.003];
      await initYmaps();
      isYmapsReady.value = true;
      mapLoading.value = false;
    } catch (e) {
      mapError.value = true;
      mapLoading.value = false;
    }
    const script = document.getElementById('vue-yandex-maps');
    if (script) {
      const handleScriptError = () => {
        mapError.value = true;
        mapLoading.value = false;
      };
      script.addEventListener('error', handleScriptError);
      onUnmounted(() => {
        script.removeEventListener('error', handleScriptError);
      });
    }
  });

  onUnmounted(() => {
    map.value = null;
    clusterer.value = null;
    clearNuxtData('map-listings-list');
  });
</script>

<template>
  <div
    :class="[
      {
        'map-catalog': target === 'catalog',
        'map-modal': target === 'modal',
      },
    ]"
  >
    <div class="header">
      <h3
        v-if="target === 'catalog'"
        id="listings"
        class="font-bold text-md3-secondaryContainer mb-4 text-[18px]"
      >
        Всего {{ mapListingsList.count }} вариантов жилья
      </h3>
      <v-btn
        class="btn"
        color="inversePrimary"
        :prepend-icon="mdiChevronLeft"
        @click="mapCatalogIsOpen = false"
        >Назад к каталогу</v-btn
      >
    </div>
    <div
      id="map"
      :class="[
        'map',
        {
          map_modal: target === 'modal',
        },
      ]"
      :style="{
        display: mapLoading ? 'none' : 'block',
      }"
    >
      <yandex-map
        v-if="isYmapsReady && !mapError"
        id="map__canvas"
        v-model="map"
        class="map__canvas"
        :settings="{
          location: {
            center: coords,
            zoom: 14,
          },
        }"
        width="100%"
      >
        <yandex-map-default-scheme-layer />
        <yandex-map-default-features-layer />
        <yandex-map-controls :settings="{ position: 'right' }">
          <yandex-map-zoom-control />
        </yandex-map-controls>
        <yandex-map-clusterer
          v-model="clusterer"
          :grid-size="2 ** 4"
          zoom-on-cluster-click
          @true-bounds="trueBounds = $event"
        >
          <yandex-map-marker
            v-for="listing of groupedListings"
            :key="listing.id"
            position="top left-center"
            :settings="{
              coordinates: [listing.longitude, listing.latitude],
            }"
            @click="openListingModal(listing.id)"
          >
            <div class="marker">
              <span class="marker__price">{{ listing.priceStr }}</span>
              <span v-if="listing.id.length > 1" class="marker__count">{{
                listing.id.length
              }}</span>
            </div>
          </yandex-map-marker>
        </yandex-map-clusterer>
      </yandex-map>
    </div>
    <div
      v-if="mapLoading && !mapError"
      style="
        display: flex;
        justify-content: center;
        height: 400px;
        flex-direction: column;
        align-items: center;
      "
    >
      <v-progress-circular color="primary" indeterminate></v-progress-circular>
    </div>
    <div
      v-if="mapError"
      style="
        margin-top: 120px;
        display: flex;
        justify-content: center;
        flex-direction: column;
        align-items: center;
      "
    >
      <v-alert
        class="w-fit"
        type="error"
        title="Ошибка загрузки карты!"
        text="Попробуйте отключить VPN."
      />
    </div>

    <v-dialog v-if="target === 'catalog'" v-model="listingModal" max-width="800px" scrollable>
      <v-card>
        <v-toolbar color="white">
          <v-btn :prepend-icon="mdiChevronLeft" @click="listingModal = false">Назад</v-btn>
        </v-toolbar>
        <v-card-item>
          <div v-if="!listingsLoading" class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ListingItemCatalog v-for="listing of currentListings" open-blank :listing="listing" />
          </div>
          <div
            v-else
            style="display: flex; justify-content: center; margin-top: 24px; margin-bottom: 56px"
          >
            <v-progress-circular color="primary" indeterminate></v-progress-circular>
          </div>
        </v-card-item>
      </v-card>
    </v-dialog>

    <v-dialog v-else v-model="listingModal" max-width="800px" scrollable>
      <v-card style="border-radius: 16px">
        <v-toolbar>
          <v-btn :prepend-icon="mdiChevronLeft" @click="listingModal = false">Назад</v-btn>
        </v-toolbar>
        <v-card-text style="padding: 0">
          <div v-if="!listingsLoading" class="grid grid-cols-1 md:grid-cols-2 gap-4 p-4">
            <ListingItemCatalog v-for="listing of currentListings" open-blank :listing="listing" />
          </div>
          <div
            v-else
            style="display: flex; justify-content: center; margin-top: 24px; margin-bottom: 56px"
          >
            <v-progress-circular color="primary" indeterminate></v-progress-circular>
          </div>
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<style scoped lang="scss">
  .header {
    display: flex;
    justify-content: space-between;
    margin-bottom: 16px;
    width: 100%;
    align-items: center;

    @media screen and (max-width: 600px) {
      display: block !important;
      margin-bottom: 0 !important;

      h3 {
        font-weight: 600;
        font-size: 16px;
      }
    }
  }

  .marker {
    top: 50%;
    left: 100%;
    right: 100%;
    border-radius: 12px;
    padding: 4px 8px;
    @apply bg-md3-blue;
    border: 1px solid #fff;
    box-shadow: 0 0 5px rgba(0, 0, 0, 0.5);
    display: flex;
    gap: 8px;
    align-items: center;
    font-size: 14px;
    white-space: nowrap;
    color: #fff;

    &__count {
      border-left: 1px solid white;
      padding-left: 8px;
    }
  }

  .map {
    &__canvas {
      height: 600px !important;
    }
  }

  .map-modal {
    .header {
      display: none !important;
    }

    .map__canvas {
      height: 100svh !important;
      width: 100%;
    }
  }
</style>
