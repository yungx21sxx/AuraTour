<script setup lang="ts">
import ListingPageContent from "~/modules/Listing/components/ListingPage/ListingPageContent.vue";

const route = useRoute();
const {id} = route.params;
const listingId = parseInt(id as string);
</script>

<template>
	<ListingPageContent 
		:listing-id="listingId" 
		target="page"
	/>
</template>