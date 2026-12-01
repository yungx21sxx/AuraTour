<script setup lang="ts">
  import type { IListingItemResponse } from '#shared/types/response/listing.response';
    import useFavorites from '~/common/stores/useFavorites';
    import ListingItemCatalog from '~/common/ui/listing/ListingItemCatalog.vue';
  import MenuMain from '~/common/ui/menu/components/MenuMain.vue';
  import type { IListingPreviewResponse } from '#shared/types/response/catalog.response';
  import { apiFetch } from '~/common/api/client';
import VTitle from '~/common/ui/base/VTitle.vue';

  const { getLocaleStoreData } = useFavorites();

  const listings = ref<IListingItemResponse[]>([]);
  const showEmptyMassage = ref(false);
  const clientLoaded = ref(false);
  const listingsLoaded = ref(false);

  onMounted(async () => {
    clientLoaded.value = true;
    const favoriteListingIDs = getLocaleStoreData();
    if (!favoriteListingIDs || favoriteListingIDs.length === 0) {
      showEmptyMassage.value = true;
      return;
    }

    const data = await apiFetch<IListingPreviewResponse[]>('/api/listings/favorites', {
      method: 'POST',
      body: {
        listingIDs: favoriteListingIDs,
      },
    });

    if (data) {
      listings.value = data.map((listing) => ({
        CID: null,
        createdAt: new Date().toISOString(),
        validated: true,
        avatar: null,
        address: listing.address,
        city: listing.city,
        id: listing.id,
        photos: listing.photos,
        places: listing.places,
        area: listing.area,
        title: listing.title,
        sourceType: listing.isHotelType ? 'ALEAN' : 'MANUAL',
        seaDistance: listing.seaDistance,
        distanceList: null,
        reviewCount: listing.reviewCount,
        averageRating: listing.averageRating,
        minPrice: listing.minPrice,
        calculatedPrices: null,
        roomCount: listing.roomCount,
        isHotelType: listing.isHotelType,
        infrastructure: null,
      }));
      listingsLoaded.value = true;
    } else {
      showEmptyMassage.value = true;
    }
  });

  const breadcrumbs = [
    {
      title: 'Главная',
      disabled: false,
      href: `/`,
    },
    {
      title: 'Избранное',
      disabled: true,
      href: ``,
    },
  ];

  const breadcrumbItems = breadcrumbs.map((item) => ({
    label: item.title,
    to: item.disabled ? undefined : item.href,
    disabled: item.disabled,
  }));
</script>

<template>
  <div class="wrapper">
    <UBreadcrumb class="mt-8" :items="breadcrumbItems" />
    <VTitle title="Избранное жилье" class="mb-4" align="left" />
    <div v-if="clientLoaded" class="favorites__body">
      <UAlert v-if="showEmptyMassage" icon="i-lucide-heart-plus" title="У вас пока нет избранного жилья" description="Здесь будет храниться ваш список избранного жилья" class="mt-4" color="neutral" variant="subtle">
        <template #actions>
          <UButton href="/search">Найти жилье</UButton>
        </template>
      </UAlert>
      <div class="grid xl:grid-cols-3 md:grid-cols-2 grid-cols-1 gap-4">
        <ListingItemCatalog v-for="listing of listings" :key="listing.id" :listing="listing" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .favorites {
    padding: 16px;
    max-width: 900px;
    width: 100%;
    margin-left: auto;
    margin-right: auto;
    margin-top: 16px;
  }
</style>
