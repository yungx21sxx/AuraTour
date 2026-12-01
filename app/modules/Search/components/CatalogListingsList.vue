<script setup lang="ts">
  import type {
    CatalogListItem,
    IListingItemResponse,
    ITourCatalogItemResponse,
  } from '#shared/types/response/listing.response';
  import ListingItemCatalog from '~/common/ui/listing/ListingItemCatalog.vue';
  import ListingItemSceleton from '~/common/ui/listing/ListingItemSceleton.vue';
  import type { CatalogKind } from '~/modules/Search/stores/useSearchStore';

  defineProps<{
    listings: CatalogListItem[];
    catalogKind: CatalogKind;
    filtering: boolean;
    listLoading: boolean;
    hasMore: boolean;
  }>();

  function asListing(item: CatalogListItem) {
    return item as IListingItemResponse;
  }

  function asTour(item: CatalogListItem) {
    return item as ITourCatalogItemResponse;
  }

  const emit = defineEmits<{
    'load-more': [];
  }>();

  const observer = ref<HTMLElement | null>(null);
  let intersectionObserver: IntersectionObserver;

  onMounted(() => {
    intersectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          emit('load-more');
        }
      });
    });

    if (observer.value) {
      intersectionObserver.observe(observer.value);
    }
  });

  watch(
    observer,
    (newVal, oldVal) => {
      if (oldVal) {
        intersectionObserver.unobserve(oldVal);
      }
      if (newVal) {
        intersectionObserver.observe(newVal);
      }
    },
    { flush: 'post' },
  );

  onBeforeUnmount(() => {
    if (intersectionObserver && observer.value) {
      intersectionObserver.unobserve(observer.value);
    }
  });
</script>

<template>
  <div>
    <div v-if="filtering">
      <div class="grid grid-cols-1 gap-x-6 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
        <ListingItemSceleton v-for="n in 5" :key="n" />
      </div>
    </div>

    <div v-else class="grid grid-cols-1 gap-x-6 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
      <ListingItemCatalog
        v-for="item in listings"
        :key="item.id"
        :catalog-kind="catalogKind"
        :listing="catalogKind === 'housing' ? asListing(item) : undefined"
        :tour="catalogKind === 'tours' ? asTour(item) : undefined"
        :modal="true"
      />
    </div>
    <div v-if="hasMore && !filtering" class="loading-indicator">
      <div
        class="h-8 w-8 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700"
        aria-hidden="true"
      />
    </div>
    <div v-if="hasMore && !filtering && !listLoading" ref="observer" class="observer"></div>
  </div>
</template>

<style scoped lang="scss">
  .observer {
    height: 30px;
  }

  .loading-indicator {
    display: flex;
    justify-content: center;
    margin-top: 24px;
  }
</style>
