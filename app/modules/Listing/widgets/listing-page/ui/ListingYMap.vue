<script setup lang="tsx">
  import { hydrateOnVisible } from 'vue';
  import { useListingPageContext } from '~/modules/Listing/features/listing-session';
  import VTitle from '~/common/ui/base/VTitle.vue';
  const { document } = useListingPageContext();
  const listingSourceType = computed(() => document.value?.source ?? 'MANUAL');
  const mainListingData = computed(() => document.value?.listing ?? null);

  const LazyAsyncMap = defineAsyncComponent({
    loader: () => import('./AsyncMap.vue'),
    loadingComponent: {
      setup() {
        return () => (
          <div class="map-loading">
            <div
              class="h-16 w-16 animate-spin rounded-full border-4 border-primary-200 border-t-primary-700"
              role="status"
              aria-label="Загрузка карты"
            />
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

  const mapDescription = computed(() => {
    if (mainListingData.value && listingSourceType.value === 'MANUAL') {
      return `${mainListingData.value.city.name}, ${mainListingData.value.address}`;
    }
    return mainListingData.value?.address;
  });
</script>

<template>
  <div class="map mt-8">
    <VTitle title="Жилье на карте" :description="mapDescription" align="left" />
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

  .map__canvas {
    height: 500px !important;

    @media screen and (max-width: 600px) {
      height: 350px !important;
    }
  }
</style>