<script setup lang="ts">
import { computed } from 'vue'
import createEmblaCarouselVue from 'embla-carousel-vue'
import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures'
import { mdiArrowLeft, mdiArrowRight } from '@mdi/js'
import ListingItemSmall from '~/modules/Listing/components/shared/ListingItemSmall.vue'
import type { IListingPreviewResponse } from '~~/types/response.types'
import type { IListingTypeSearchItem } from '~/modules/Booking/types/response.types'

const props = defineProps<{
   allTypesWithListings: {
      id: number
      name: number
      value: number
      listings: IListingPreviewResponse[]
   }[] | null
   type: IListingTypeSearchItem
   typeId: number
   isLoaded: boolean
}>()

const emit = defineEmits(['open-modal'])

const listings = computed(() => {
   if (!props.allTypesWithListings) return []
   const type = props.allTypesWithListings.find((t) => t.id === props.typeId)
   return type?.listings || []
})

// ВНИМАНИЕ: вызываем createEmblaCarouselVue СРАЗУ, не в onMounted
const [emblaRef, emblaApi] = createEmblaCarouselVue(
    {
       align: 'start',
       containScroll: 'trimSnaps',
       dragFree: true,
    },
    [WheelGesturesPlugin()]
)

const scrollPrev = () => emblaApi.value?.scrollPrev()
const scrollNext = () => emblaApi.value?.scrollNext()

const handleOpenModal = (listingData) => {
   emit('open-modal', listingData)
}
</script>

<template>
   <div class="embla" >
      <div class="embla__viewport" ref="emblaRef" >
         <div class="embla__container">
            <div
                v-if="!props.isLoaded"
                v-for="n in 5"
                :key="`skeleton-${n}`"
                class="embla__slide"
            >
               <v-skeleton-loader
                   class="listings-swiper__skeleton mr-4"
                   type="card, list-item-two-line"
                   width="280"
                   height="250"
               />
            </div>

            <div
                v-else
                v-for="(listing, index) in listings"
                :key="listing.id"
                class="embla__slide"
            >
               <ListingItemSmall
                   class="listings-swiper__listing"
                   :listing="listing"
                   mobile
                   @open-modal="handleOpenModal"
               />
            </div>
         </div>
      </div>
   </div>

   <div class="listings-swiper__footer">
      <div class="btns">
         <v-btn @click="scrollPrev" :icon="mdiArrowLeft" variant="tonal" aria-label="Влево" />
         <v-btn @click="scrollNext" :icon="mdiArrowRight" variant="tonal" aria-label="Вправо" />
      </div>
      <div class="footer__action">
         <slot name="action" />
      </div>
   </div>
</template>

<style scoped lang="scss">
.embla {
   overflow: hidden;
   position: relative;
}

.embla__viewport {
   overflow: hidden;
   width: 100%;
}

.embla__container {
   display: flex;
   gap: 16px;
}

.embla__slide {
   flex: 0 0 auto;
   width: fit-content;
   display: flex;
   justify-content: center;
   align-items: center;
   //padding-bottom: 16px;
}

.listings-swiper__footer {
   display: flex;
   flex-wrap: wrap;
   align-items: center;
   gap: 16px;
   margin-top: 16px;
}

.btns {
   display: flex;
   align-items: center;
   gap: 16px;
}
</style>