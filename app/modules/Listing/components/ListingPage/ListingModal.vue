<script setup lang="ts">
import ListingPageContent from "./ListingPageContent.vue";
import { mdiArrowLeft } from "@mdi/js";
import ListingModalToolbar from "~/modules/Listing/components/ListingPage/ListingModalToolbar.vue";
import AleanPageContent from "~/modules/Listing/components/ListingPage/AleanPageContent.vue";
import useListingModal from "~/modules/Search/composables/useListingModal";

interface Props {
    listingId: number;
    source: "MANUAL" | "ALEAN";
    listingCID?: string | undefined;
}

const props = defineProps<Props>();
const isOpen = defineModel<boolean>("isOpen");

const {closeModal} = useListingModal();
const pullDownThreshold = ref(150)

async function load ({ done }) {
   closeModal();
   done('ok')
}

</script>

<template>
    <v-dialog v-model="isOpen" fullscreen transition="scroll-y-transition">
        <v-card class="modal-container" color="white">
            <div class="modal-header">
                <ListingModalToolbar
                    @on-close="closeModal"
                    :listing-id="listingId"
                />
            </div>
            <div class="modal-content">
               <v-pull-to-refresh
                   :pull-down-threshold="pullDownThreshold"
                   @load="load"
               >
                  <ListingPageContent
                      :listing-id="listingId"
                      target="modal"
                      :key="`manual-${listingId}`"
                      v-if="isOpen && source === 'MANUAL'"
                      @hook:unmounted="
                        () => console.log('Unmounted listing', listingId)
                    "
                  />
                  <AleanPageContent
                      target="modal"
                      :listingCID="listingCID"
                      :key="`alean-${listingCID || listingId}`"
                      v-else-if="isOpen && listingCID && source === 'ALEAN'"
                  />
               </v-pull-to-refresh>
            </div>
        </v-card>
    </v-dialog>
</template>

<style scoped lang="scss">
.modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.8);
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
}

.modal-container {
    background: white;
    min-height: 100dvh;
    height: fit-content;
}

.modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: white;
    position: sticky;
    top: 0;
    z-index: 10;
}

.close-button {
    background: none;
    border: none;
    font-size: 24px;
    cursor: pointer;
    padding: 8px;
    border-radius: 50%;
    width: 40px;
    height: 40px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #666;
    transition: all 0.2s;

    &:hover {
        background: #f5f5f5;
        color: #333;
    }
}

.modal-content {
    //flex: 1;
    overflow-y: auto;
   height: fit-content;
   padding: 0;
   margin: 0;
}

@media screen and (max-width: 768px) {
    .modal-backdrop {
        padding: 0;
    }
}
</style>
