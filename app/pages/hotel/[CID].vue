<script setup lang="ts">
import UnifiedListingPageContent from '~/modules/Listing/widgets/listing-page/ui/UnifiedListingPageContent.vue'

const route = useRoute()
const { CID } = route.params

definePageMeta({
  scrollToTop: false,
  middleware: ['listing-desktop-ssr']
})
</script>

<template>
  <UnifiedListingPageContent :key="CID as string" :listing-c-i-d="CID as string" />
</template>
