<script setup lang="tsx">
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import { hydrateOnVisible } from 'vue';
  import { VProgressCircular } from 'vuetify/components';

  const { mainListingData, listingSourceType } = useListing();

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
    <p v-if="listingSourceType === 'MANUAL'" class="mb-6">
      {{ mainListingData.city.name }}, {{ mainListingData.address }}
    </p>
    <p v-else class="mb-6">{{ mainListingData.address }}</p>

    <LazyAsyncMap :listing="mainListingData" hydrate-on-visible :hydrate-after="2000" />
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
