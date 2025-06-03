<script setup lang="ts">



import AleanPageContent from "~/modules/Listing/components/ListingPage/AleanPageContent.vue";

const route = useRoute();
const {CID} = route.params;
</script>


<template>
   <AleanPageContent
       target="page"
       :listingCID="CID"
   />
</template>