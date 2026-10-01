<script setup lang="ts">
  import { storeToRefs } from 'pinia';

  import {
    initYmaps,
    YandexMap,
    YandexMapControls,
    YandexMapDefaultFeaturesLayer,
    YandexMapDefaultSchemeLayer,
    YandexMapMarker,
    YandexMapZoomControl,
  } from 'vue-yandex-maps';

  import { mdiHome } from '@mdi/js';
  import type { Feature, YMap } from '@yandex/ymaps3-types';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import { useListingFormStore } from '~/modules/Admin/ListingCRUD/stores/useListingFormStore';

  const listingFormStore = useListingFormStore();
  const { formData } = storeToRefs(listingFormStore);

  const selectedAddress = ref<Feature | null>(null);
  const addresses = ref<Feature[]>([]);
  const searchQuery = ref('');
  const map = shallowRef<null | YMap>(null);

  if (
    formData.value.coords.longitude !== null &&
    formData.value.coords.width !== null &&
    formData.value.address
  ) {
    selectedAddress.value = {
      properties: { description: '', name: formData.value.address },
      geometry: {
        coordinates: [formData.value.coords.longitude, formData.value.coords.width],
        type: 'Point',
      },
    };
  }
  const addressInput = ref('');
  const cordsInput = ref('');
  let searchDebounceTimer: ReturnType<typeof setTimeout> | null = null;

  const fetchAddresses = async (query: string) => {
    if (query.length === 0) {
      addresses.value = [];
      return;
    }
    await initYmaps();
    addresses.value = await ymaps3.search({ text: query });
  };
  const onAddressSelect = (address: Feature) => {
    selectedAddress.value = address;
    addresses.value = [];
    searchQuery.value = '';
    listingFormStore.setAddress(address);
  };

  const setCoords = () => {
    const coords = cordsInput.value.split(',').map((value) => Number.parseFloat(value.trim()));
    if (coords.length < 2 || Number.isNaN(coords[0]) || Number.isNaN(coords[1])) {
      return;
    }

    const [latitude, longitude] = coords as [number, number];

    const address: Feature = {
      properties: { description: '', name: addressInput.value },
      geometry: {
        coordinates: [longitude, latitude],
        type: 'Point',
      },
    };
    selectedAddress.value = address;
    listingFormStore.setAddress(address);
  };

  watch(searchQuery, (value) => {
    if (searchDebounceTimer) {
      clearTimeout(searchDebounceTimer);
    }

    searchDebounceTimer = setTimeout(() => {
      fetchAddresses(value);
    }, 200);
  });

  onBeforeUnmount(() => {
    if (searchDebounceTimer) {
      clearTimeout(searchDebounceTimer);
    }
  });
  const tab = ref(1);
</script>

<template>
  <section class="address mt-4">
    <h3 class="address__title">Рассположение</h3>
    <p class="address__description">
      Введите полный адрес, затем выберите его в выпадающем меню. Если объект не имеет адреса/номера
      дома, то введите приблизительный и укажите координаты.
    </p>
    <div class="address__content">
      <v-tabs v-model="tab" color="#7059FF">
        <v-tab :value="1">По улице</v-tab>
        <v-tab :value="2">По координатам</v-tab>
      </v-tabs>
      <v-window v-model="tab">
        <v-window-item :value="1">
          <v-text-field v-model="searchQuery" clearable variant="outlined" label="Полный адрес" />
          <v-scroll-y-transition>
            <div v-if="addresses.length > 0" class="address__search-results">
              <v-list>
                <v-list-item
                  v-for="address of addresses"
                  :key="`${address.properties.name}-${address.properties.description}`"
                  :title="address.properties.name"
                  :subtitle="address.properties.description"
                  @click="onAddressSelect(address)"
                />
              </v-list>
            </div>
          </v-scroll-y-transition>
        </v-window-item>
        <v-window-item :value="2">
          <form class="address__coords-form" @submit.prevent="setCoords">
            <v-text-field v-model="addressInput" required variant="outlined" label="Полный адрес" />
            <v-text-field
              v-model="cordsInput"
              required
              variant="outlined"
              label="Координаты из яндекса"
            />
            <BtnPrimary type="submit">Сохранить</BtnPrimary>
          </form>
        </v-window-item>
        <div v-if="selectedAddress" class="map listingFormData-block">
          <h2 class="mb-2">Жилье на карте</h2>
          <p><strong>Город, регион:</strong> {{ selectedAddress.properties.description }}</p>
          <p class="mb-4"><strong>Улица дом:</strong> {{ selectedAddress.properties.name }}</p>

          <yandex-map
            v-model="map"
            class="map__canvas"
            :settings="{
              location: {
                center: selectedAddress.geometry?.coordinates,
                zoom: 17,
              },
            }"
            width="100%"
          >
            <yandex-map-default-scheme-layer />
            <yandex-map-default-features-layer />
            <yandex-map-controls :settings="{ position: 'right' }">
              <yandex-map-zoom-control />
            </yandex-map-controls>
            <yandex-map-marker
              v-if="selectedAddress.geometry"
              position="top left-center"
              :settings="{
                coordinates: selectedAddress.geometry?.coordinates,
              }"
            >
              <div class="marker">
                <v-icon color="#fff" size="x-large" :icon="mdiHome"></v-icon>
              </div>
            </yandex-map-marker>
          </yandex-map>
        </div>
      </v-window>
    </div>
  </section>
</template>

<style scoped lang="scss">
  .address {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 24px;
    background: #f7f8fc;
    border-radius: 24px;

    &__title {
      font-size: 24px;
      font-weight: 700;
      line-height: 1.2;
      margin: 0;
    }

    &__description {
      color: #6a6d81;
      margin: 0;
    }

    &__content {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    &__search-results {
      background: #fff;
      border-radius: 16px;
      overflow: hidden;
    }

    &__coords-form {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    :deep(.v-input__details) {
      min-height: 12px;
      padding-top: 2px;
    }
  }

  .marker {
    top: 50%;
    left: 100%;
    right: 100%;
    width: 50px;
    height: 50px;
    background: #7059ff;
    border-radius: 50%;
    border: 2px solid #fff;
    box-shadow: 0 0 5px rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .map {
    &__canvas {
      height: 500px !important;

      @media screen and (max-width: 600px) {
        height: 350px !important;
      }
    }
  }
</style>
