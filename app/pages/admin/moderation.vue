<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import type { IListingItemResponse } from '#shared/types/response/listing.response';
  import AdminPageHeader from '~/common/admin/AdminPageHeader.vue';
  import ListingItemCatalog from '~/common/ui/listing/ListingItemCatalog.vue';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN],
  });

  const { data: listings } = await useFetch<IListingItemResponse[]>('/api/listings/moderation', {
    transform: (items) =>
      items.map((listing) => ({
        ...listing,
        createdAt: listing.createdAt ?? new Date().toISOString(),
        validated: listing.validated ?? false,
        avatar: listing.avatar ?? null,
        distanceList: listing.distanceList ?? null,
        calculatedPrices: listing.calculatedPrices ?? null,
        infrastructure: listing.infrastructure ?? null,
        isHotelType: listing.isHotelType ?? false,
      })),
  });
</script>

<template>
  <div v-if="listings" class="flex flex-col gap-4">
    <AdminPageHeader />
    <v-alert v-if="listings.length === 0" class="mb-4" type="info">Пока нет объектов</v-alert>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      <ListingItemCatalog
        v-for="listing of listings"
        :key="listing.id"
        :listing="listing"
        target="lk"
      />
    </div>
  </div>
</template>

<style scoped lang="scss"></style>
