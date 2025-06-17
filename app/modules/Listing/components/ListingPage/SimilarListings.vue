<script setup lang="tsx">
import useListing from "~/modules/Listing/composables/useListing"
import type { IListingPreviewResponse } from "~/modules/Listing/types/response.types"
import createEmblaCarouselVue from 'embla-carousel-vue'
import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures'
import { mdiArrowLeft, mdiArrowRight } from '@mdi/js'
import ListingItemSmall from '~/modules/Listing/components/shared/ListingItemSmall.vue'
import type { IListingTypeSearchItem } from '~/modules/Booking/types/response.types'

const { listing, mainListingData } = useListing()

const loaded = ref(false)
const targetRef = ref<HTMLElement | null>(null)




onMounted(() => {
   const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
         loaded.value = true
         observer.disconnect()
      }
   }, { threshold: 0.1 })
   if (targetRef.value) observer.observe(targetRef.value)
})

const { data, pending } = useLazyAsyncData<{ listings: IListingPreviewResponse[]; totalCount: number }>(
    'similar-listings',
    () =>
        $fetch('/api/listings/similar', {
           method: 'POST',
           body: {
              typeId: mainListingData.value.type.id,
              listingId: mainListingData.value.id
           }
        }),
    {
       // 🔥 Данные не загружаются сразу
       immediate: false,
       watch: [loaded]
    }
)

async function goToCategory() {
   await navigateTo({
      path: '/search',
      query: {
         housingTypesId: [mainListingData.value.type.id]
      }
   })
}

const [emblaRef, emblaApi] = createEmblaCarouselVue(
    {
       align: 'start',
       containScroll: 'trimSnaps',
       dragFree: true
    },
    [WheelGesturesPlugin()]
)

const scrollPrev = () => emblaApi.value?.scrollPrev()
const scrollNext = () => emblaApi.value?.scrollNext()
</script>

<template>
	<div class="similar" ref="targetRef">
		<h2 class="similar__title">Похожие объекты</h2>
      <div class="embla" >
         <div class="embla__viewport" ref="emblaRef" >
            <div class="embla__container">
               <div
                   v-if="pending"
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
                   v-else-if="!pending && data"
                   v-for="(listing, index) in data.listings"
                   :key="listing.id"
                   class="embla__slide"
               >
                  <ListingItemSmall
                      class="listings-swiper__listing"
                      :listing="listing"
                      mobile
                      :modal="false"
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
            <v-btn v-if="!pending && data" @click="goToCategory" class="types__btn"  elevation="0">Смотреть {{numberToVariantsString(data.totalCount)}}</v-btn>
         </div>
      </div>
	</div>

</template>

<style scoped lang="scss">
.similar {
	&__title {
		font-size: 24px;
		margin-bottom: 16px;
	}
}

.map-loading {
	display: flex;
	justify-content: center;
	align-items: center;
	height: 500px;
	
	@media screen and (max-width: 600px) {
		height: 350px;
	}
}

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
   padding-bottom: 32px;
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

