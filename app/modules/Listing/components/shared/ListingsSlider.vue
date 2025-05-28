<template>
   <swiper
       :spaceBetween="16"
       :slidesPerView="'auto'"
       :scrollbar="{
	        enabled: true,
	        // dragClass: 'swiper-multiply__scrollbar',
	        draggable: true,
	        dragSize: isMobile ? 40 : 'auto'
	    }"
       :mousewheel="{
         forceToAxis: true,
         releaseOnEdges: true,
         sensitivity: 1,
       }"
       :free-mode="!isMobile"
       :modules="modules"
       @swiper="getSwiperInstance"
       class="listings-swiper"
   >
      <!-- Skeleton loader во время загрузки -->
      <template v-if="!isLoaded">
         <swiper-slide
             v-for="n in 5"
             :key="`skeleton-${n}`"
             class="listings-swiper__slide"
             :style="{
				paddingBottom: '32px'
			}"
         >
            <v-skeleton-loader
                class="listings-swiper__skeleton mr-4"
                type="card, list-item-two-line"
                width="280"
                height="250"
            ></v-skeleton-loader>
         </swiper-slide>
      </template>
      
      <!-- Реальные объекты после загрузки -->
      <template v-else>
         <swiper-slide
             v-for="(listing, index) of listings"
             :key="listing.id"
             class="listings-swiper__slide"
             :style="{
				paddingBottom: '32px'
			}"
         >
            <ListingItemSmall class="listings-swiper__listing" :listing="listing" mobile/>
         </swiper-slide>
      </template>
   </swiper>
   <div class="listings-swiper__footer">
      <div class="btns" >
         <v-btn @click="swiperController.slidePrev()" :icon="mdiArrowLeft" variant="tonal" aria-label="Влево"></v-btn>
         <v-btn @click="swiperController.slideNext()" :icon="mdiArrowRight" variant="tonal" aria-label="Вправо"></v-btn>
      </div>
      <div class="footer__action">
         <slot name="action"/>
      </div>
   </div>
</template>
<script setup lang="ts">
// Import Swiper Vue.js components
import {Swiper, SwiperSlide} from "swiper/vue";
// Import Swiper styles
import 'swiper/css';

import 'swiper/css/pagination';
import 'swiper/css/navigation';
import 'swiper/css/free-mode';
import 'swiper/css/scrollbar';
import 'swiper/css/mousewheel';

// import required modules
import {mdiArrowLeft, mdiArrowRight} from "@mdi/js"
import type {IListingPreviewResponse} from "~~/types/response.types";
import ListingItemSmall from "~/modules/Listing/components/shared/ListingItemSmall.vue";
import {FreeMode, Mousewheel, Navigation, Pagination, Scrollbar, Virtual} from "swiper/modules";
import type {IListingTypeSearchItem} from "~/modules/Booking/types/response.types";
const {isMobile} = useDevice()

const swiperController = ref();


interface AllTypesWithListings {
   id: number,
   name: number,
   value: number,
   listings: IListingPreviewResponse[]
}

//@ts-ignore
const getSwiperInstance = (swiper) => {
   swiperController.value = swiper;
}

const {allTypesWithListings, typeId, isLoaded} = defineProps<{
   allTypesWithListings: AllTypesWithListings[] | null,
   type: IListingTypeSearchItem
   typeId: number,
   isLoaded: boolean,
}>()

const modules = [Pagination, Navigation, FreeMode, Scrollbar, Mousewheel];

const listings = computed(() => {
   if (!allTypesWithListings) return []
      const type = allTypesWithListings.find(type => type.id === typeId)
   if (!type) return []
      return type.listings
})

</script>


<style lang="scss">

.swiper-button-next:after, .swiper-button-prev:after  {
   color: #7059FF;
   padding: 16px;
}



.listings-swiper {

   .swiper-scrollbar-drag {
      //background: rgba(white, .9) !important;
      height: 10px !important;
      background: #415f91 !important;
   }

   .swiper-horizontal > .swiper-scrollbar, .swiper-scrollbar.swiper-scrollbar-horizontal {
      height: 10px !important;
   }



   &__slide {
      width: fit-content !important;
      display: flex !important;
      justify-content: center !important;
      align-items: center !important;
   }

   &__img {
      display: block;
      height: 400px;
   }

   &__footer {

      margin-top: 16px;
   }

   &__footer {


      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 16px;
      margin-top: 16px;
   }

}

.btns {

   display: flex;
   align-items: center;
   gap: 16px;

}
</style>