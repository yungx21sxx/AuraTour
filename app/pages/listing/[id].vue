<script setup lang="ts">
import UnifiedListingPageContent from "~/modules/Listing/components/ListingPage/UnifiedListingPageContent.vue";

const route = useRoute();
const {id} = route.params;
const listingId = parseInt(id as string);
</script>

<template>
	<UnifiedListingPageContent 
		:listing-id="listingId" 
		target="page"
	/>
</template>