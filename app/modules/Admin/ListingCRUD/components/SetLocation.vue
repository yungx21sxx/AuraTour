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

  import { mdiHome, mdiMapMarkerOutline } from '@mdi/js';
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
  <section
    class="mt-6 flex flex-col gap-3 [&_.v-input__details]:min-h-3 [&_.v-input__details]:pt-0.5"
  >
    <div class="mb-2 flex items-center gap-3">
      <span
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
      >
        <v-icon :icon="mdiMapMarkerOutline" size="21" />
      </span>
      <h3 class="m-0 text-[22px] font-semibold leading-tight max-[500px]:text-xl">Расположение</h3>
    </div>
    <p class="m-0 text-sm leading-relaxed text-[#6a6d81]">
      Введите полный адрес, затем выберите его в выпадающем меню. Если объект не имеет адреса/номера
      дома, то введите приблизительный и укажите координаты.
    </p>
    <div class="flex flex-col gap-3">
      <v-tabs v-model="tab" color="#7059FF">
        <v-tab :value="1">По улице</v-tab>
        <v-tab :value="2">По координатам</v-tab>
      </v-tabs>
      <v-window v-model="tab">
        <v-window-item :value="1">
          <v-text-field v-model="searchQuery" clearable variant="outlined" label="Полный адрес" />
          <v-scroll-y-transition>
            <div v-if="addresses.length > 0" class="overflow-hidden rounded-2xl bg-white">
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
          <form class="flex flex-col gap-3" @submit.prevent="setCoords">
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
        <div v-if="selectedAddress">
          <h2 class="mb-2 text-lg font-semibold leading-tight">Жилье на карте</h2>
          <p><strong>Город, регион:</strong> {{ selectedAddress.properties.description }}</p>
          <p class="mb-4"><strong>Улица дом:</strong> {{ selectedAddress.properties.name }}</p>

          <yandex-map
            v-model="map"
            class="!h-[500px] max-[600px]:!h-[350px]"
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
              <div
                class="top-1/2 right-full left-full flex h-[50px] w-[50px] items-center justify-center rounded-full border-2 border-solid border-white bg-[#7059ff] shadow-[0_0_5px_rgba(0,0,0,0.5)]"
              >
                <v-icon color="#fff" size="x-large" :icon="mdiHome"></v-icon>
              </div>
            </yandex-map-marker>
          </yandex-map>
        </div>
      </v-window>
    </div>
  </section>
</template>
