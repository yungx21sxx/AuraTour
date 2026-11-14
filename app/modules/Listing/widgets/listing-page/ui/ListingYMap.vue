<script setup lang="tsx">
  import { hydrateOnVisible } from 'vue';
  import { VProgressCircular } from 'vuetify/components';
  import { useListingPageContext } from '~/modules/Listing/features/listing-session';

  const { document } = useListingPageContext();
  const listingSourceType = computed(() => document.value?.source ?? 'MANUAL');
  const mainListingData = computed(() => document.value?.listing ?? null);

  const LazyAsyncMap = defineAsyncComponent({
    loader: () => import('./AsyncMap.vue'),
    loadingComponent: {
      setup() {
        return () => (
          <div class="map-loading">
            <VProgressCircular indeterminate size="64" color="primary" />
          </div>
        );
      },
    },
    delay: 500,
    timeout: 10000,
    hydrate: hydrateOnVisible({
      threshold: 0.5,
    }),
  });
</script>

<template>
  <div class="map mt-8">
    <h2 class="mb-2">Жилье на карте</h2>
    <p v-if="mainListingData && listingSourceType === 'MANUAL'" class="mb-6">
      {{ mainListingData.city.name }}, {{ mainListingData.address }}
    </p>
    <p v-else-if="mainListingData" class="mb-6">{{ mainListingData.address }}</p>

    <LazyAsyncMap
      v-if="mainListingData"
      :listing="mainListingData"
      hydrate-on-visible
      :hydrate-after="2000"
    />
  </div>
</template>

<style scoped lang="scss">
  .map-loading {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 500px;

    @media screen and (max-width: 600px) {
      height: 350px;
    }
  }

  .marker {
    /* сохраните существующие стили маркера */
  }

  .map__canvas {
    height: 500px !important;

    @media screen and (max-width: 600px) {
      height: 350px !important;
    }
  }
</style>
