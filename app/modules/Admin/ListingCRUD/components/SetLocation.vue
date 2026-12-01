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
  const coordsForm = reactive({
    address: '',
    coordinates: '',
  });

  function validateCoords(form: { address: string; coordinates: string }) {
    const errors: { name: string; message: string }[] = [];
    if (!form.address.trim()) errors.push({ name: 'address', message: 'Введите адрес' });
    const [latitude, longitude] = form.coordinates
      .split(',')
      .map((part) => Number.parseFloat(part.trim()));
    if (!form.coordinates.trim()) errors.push({ name: 'coordinates', message: 'Введите координаты' });
    else if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      errors.push({ name: 'coordinates', message: 'Введите числовые широту и долготу' });
    }
    return errors;
  }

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
    const coords = coordsForm.coordinates.split(',').map((value) => Number.parseFloat(value.trim()));
    if (coords.length < 2 || Number.isNaN(coords[0]) || Number.isNaN(coords[1])) {
      return;
    }

    const [latitude, longitude] = coords as [number, number];

    const address: Feature = {
      properties: { description: '', name: coordsForm.address },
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

  const locationTabs = [
    { label: 'По улице', value: 1 },
    { label: 'По координатам', value: 2 },
  ];
</script>

<template>
  <section class="mt-6 flex flex-col gap-3">
    <div class="mb-2 flex items-center gap-3">
      <span
        class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-800"
      >
        <UIcon name="i-lucide-map-pin" class="size-[21px]" />
      </span>
      <h3 class="m-0 text-[22px] font-semibold leading-tight max-[500px]:text-xl">Расположение</h3>
    </div>
    <p class="m-0 text-sm leading-relaxed text-[#6a6d81]">
      Введите полный адрес, затем выберите его в выпадающем меню. Если объект не имеет адреса/номера
      дома, то введите приблизительный и укажите координаты.
    </p>
    <div class="flex flex-col gap-3">
      <UTabs v-model="tab" :content="false" :items="locationTabs" />
      <div v-if="tab === 1">
        <UFormField label="Полный адрес" class="w-full">
          <UInput v-model="searchQuery" class="w-full">
            <template v-if="searchQuery" #trailing>
              <UButton
                type="button"
                color="neutral"
                variant="ghost"
                size="xs"
                square
                aria-label="Очистить"
                @click="searchQuery = ''"
              >
                <UIcon name="i-lucide-x" class="size-4" />
              </UButton>
            </template>
          </UInput>
        </UFormField>
        <div v-if="addresses.length > 0" class="overflow-hidden rounded-2xl bg-white">
          <button
            v-for="address of addresses"
            :key="`${address.properties.name}-${address.properties.description}`"
            type="button"
            class="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left hover:bg-primary-50"
            @click="onAddressSelect(address)"
          >
            <span class="min-w-0">
              <span class="block">{{ address.properties.name }}</span>
              <span class="block text-sm text-neutral-500">{{
                address.properties.description
              }}</span>
            </span>
          </button>
        </div>
      </div>
      <UForm
        v-if="tab === 2"
        :validate="validateCoords"
        :state="coordsForm"
        class="flex flex-col gap-3"
        @submit="setCoords"
      >
        <UFormField name="address" label="Полный адрес" required class="w-full">
          <UInput v-model="coordsForm.address" class="w-full" />
        </UFormField>
        <UFormField name="coordinates" label="Координаты из яндекса" required class="w-full">
          <UInput v-model="coordsForm.coordinates" class="w-full" />
        </UFormField>
        <BtnPrimary type="submit">Сохранить</BtnPrimary>
      </UForm>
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
              <UIcon name="i-lucide-house" class="size-10 text-white" />
            </div>
          </yandex-map-marker>
        </yandex-map>
      </div>
    </div>
  </section>
</template>
