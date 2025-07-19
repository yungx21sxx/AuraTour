<template>
    <v-app :theme="theme">
      <MenuFixed/>
      <div class="main">
        <slot/>
        <ListingModal
            v-model:is-open="listingModalIsOpen"
            v-if="listingModalIsOpen"
            :listing-id="currentListingId"
            :key="currentListingId"
            :listing-c-i-d="currentListingCID"
            :source="currentSource"
        />
      </div>
      <CFooter/>
    </v-app>
</template>


<style lang="scss">
.main {
  min-height: calc(100svh - 56px - 270px);
}
</style>

<script setup lang="ts">
import { onMounted } from 'vue'
import MenuFixed from "~/modules/Menu/components/MenuFixed.vue";
import useListingModal from "~/modules/Search/composables/useListingModal";
import ListingModal from "~/modules/Listing/components/ListingPage/ListingModal.vue";
import useAppTheme from "~/modules/Common/useAppTheme";

const {theme} = useAppTheme();



const {
  isOpen: listingModalIsOpen,
  currentListingId,
  currentListingCID,
  currentSource,
  openModal: openListingModal,
  closeModal: closeListingModal
} = useListingModal()
</script>