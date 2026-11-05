<script setup lang="ts">
  import UnifiedListingPageContent from '~/modules/Listing/widgets/listing-page/ui/UnifiedListingPageContent.vue';

  const route = useRoute();
  const { CID } = route.params;

  definePageMeta({
    scrollToTop: true,
  });
</script>

<template>
  <UnifiedListingPageContent :key="CID as string" target="page" :listing-c-i-d="CID as string" />
</template>
