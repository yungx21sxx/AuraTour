<script setup lang="ts">
  import type {
    IListingItemResponse,
    ListingMapPoint,
  } from '#shared/types/response/listing.response';
  import { mdiChevronLeft } from '@mdi/js';
  import type { LngLatBounds, YMap } from '@yandex/ymaps3-types';
  import {
    initYmaps,
    YandexMap,
    YandexMapClusterer,
    YandexMapControls,
    YandexMapDefaultFeaturesLayer,
    YandexMapDefaultSchemeLayer,
    YandexMapMarker,
    YandexMapZoomControl,
  } from 'vue-yandex-maps';
  import ListingItemCatalog from '~/common/ui/listing/ListingItemCatalog.vue';
  import { ApiError } from '~/common/api/client';
  import { useDebounce } from '~/common/lib/useDebounce';
  import { fetchListingsFromPoint } from '~/modules/Search/services/CatalogApiService';
  import { useSearchStore } from '~/modules/Search/stores/useSearchStore';

  const search = useSearchStore();

  const emit = defineEmits<{
    error: [error: ApiError];
  }>();

  type Coordinates = [number, number];

  export interface ListingMapPointFormatted {
    id: number[];
    longitude: number;
    latitude: number;
    address: string;
    priceStr: string;
  }

  const props = withDefaults(
    defineProps<{
      target?: 'modal' | 'catalog';
      active?: boolean;
    }>(),
    {
      target: 'catalog',
      active: false,
    },
  );
  const map = shallowRef<null | YMap>(null);
  const clusterer = shallowRef(null);
  const trueBounds = ref<LngLatBounds>([
    [0, 0],
    [0, 0],
  ]);

  const { data: mapListingsList } = await useAsyncData('map-listings-list', () =>
    search.fetchMapListings(),
  );

  const refreshMapPoints = useDebounce(() => {
    if (!props.active) return;
    void refreshNuxtData('map-listings-list');
  }, 500);

  watch(
    () => [search.filtersDto, search.booking],
    () => {
      if (!props.active) return;
      refreshMapPoints();
    },
  );
  function groupListingsByAddress(items: ListingMapPoint[]): ListingMapPointFormatted[] {
    const map = new Map<string, ListingMapPointFormatted>();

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
            if (!listing) return 0;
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

  const mapPoints = computed<ListingMapPoint[]>(() => mapListingsList.value?.points ?? []);
  const groupedListings = computed<ListingMapPointFormatted[]>(() =>
    groupListingsByAddress(mapPoints.value),
  );

  const listingModal = ref(false);
  const currentListings = ref<IListingItemResponse[]>([]);
  const listingsLoading = ref(false);

  const openListingModal = async (ids: number[]): Promise<void> => {
    listingModal.value = true;
    listingsLoading.value = true;

    try {
      const listings = await fetchListingsFromPoint(ids, search.booking);

      currentListings.value = listings.sort((a, b) => {
        if (a.calculatedPrices && b.calculatedPrices) {
          return a.calculatedPrices.totalPrice - b.calculatedPrices.totalPrice;
        }
        return a.minPrice - b.minPrice;
      });
    } catch (error) {
      currentListings.value = [];
      if (!(error instanceof ApiError)) throw error;
      emit('error', error);
    } finally {
      listingsLoading.value = false;
    }
  };

  const mapLoading = ref(true);
  const mapError = ref(false);
  const isYmapsReady = ref(false);

  watch(map, () => {
    mapLoading.value = false;
  });

  watch(
    YandexMap.loadStatus,
    (status) => {
      if (status === 'loaded') {
        mapLoading.value = false;
        isYmapsReady.value = true;
      }
      if (YandexMap.loadError.value || status === 'error') {
        mapError.value = true;
        mapLoading.value = false;
      }
    },
    { deep: true },
  );

  const coords = ref<Coordinates>([40.983, 43.003]);

  let script: HTMLElement | null = null;
  const handleScriptError = () => {
    mapError.value = true;
    mapLoading.value = false;
  };
  onMounted(async () => {
    if (!import.meta.client) return;
    try {
      const first = mapListingsList.value?.points?.[0];
      coords.value = first ? [first.longitude, first.latitude] : [40.983, 43.003];
      await initYmaps();
      isYmapsReady.value = true;
      mapLoading.value = false;
    } catch {
      mapError.value = true;
      mapLoading.value = false;
    }
    script = document.getElementById('vue-yandex-maps');
    if (script) {
      script.addEventListener('error', handleScriptError);
    }
  });

  onUnmounted(() => {
    if (script) {
      script.removeEventListener('error', handleScriptError);
    }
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
            :key="listing.id[0]"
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
            <ListingItemCatalog
              v-for="listing of currentListings"
              :key="listing.id"
              open-blank
              catalog-kind="housing"
              :listing="listing"
            />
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
            <ListingItemCatalog
              v-for="listing of currentListings"
              :key="listing.id"
              open-blank
              catalog-kind="housing"
              :listing="listing"
            />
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
