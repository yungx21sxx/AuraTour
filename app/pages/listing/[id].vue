<script setup lang="ts">
  import UnifiedListingPageContent from '~/modules/Listing/widgets/listing-page/ui/UnifiedListingPageContent.vue';

  const route = useRoute();
  const { id } = route.params;
  const listingId = parseInt(id as string);

  interface City {
    name: string;
    slug: string;
    //search/city/[slug]
    path: string;
    listingCount: number;
    types: Type[];
  }

  interface Type {
    name: string;
    //это поле value в бд
    listingCount: number;
    slug: string;
    //search/city/[slug]/[type]
    path: string;
  }

  type seoPages = City[];
</script>

<template>
  <UnifiedListingPageContent :key="listingId" :listing-id="listingId" target="page" />
</template>
