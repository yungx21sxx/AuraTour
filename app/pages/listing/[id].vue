<script setup lang="ts">
  import UnifiedListingPageContent from '~/modules/Listing/widgets/listing-page/ui/UnifiedListingPageContent.vue';

  const route = useRoute();
  const { id } = route.params;
  const listingId = parseInt(id as string);

  definePageMeta({
    scrollToTop: true,
  });
</script>

<template>
  <UnifiedListingPageContent :key="listingId" :listing-id="listingId" target="page" />
</template>
