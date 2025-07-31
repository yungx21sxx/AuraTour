<script setup lang="ts">
import UnifiedListingPageContent from "~/modules/Listing/components/ListingPage/UnifiedListingPageContent.vue";

const route = useRoute();
const {CID} = route.params;
</script>

<template>
   <UnifiedListingPageContent
       target="page"
       :listing-c-i-d="CID as string"
   />
</template>