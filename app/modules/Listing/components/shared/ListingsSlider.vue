<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, watch } from 'vue'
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
   typeId: number
   isLoaded: boolean
}>()

const emit = defineEmits(['open-modal'])

const listings = computed(() => {
   if (!props.allTypesWithListings) return []
   const type = props.allTypesWithListings.find((t) => t.id === props.typeId)
   return type?.listings || []
})

// Уникальный ключ для сохранения позиции этого слайдера
const storageKey = computed(() => `listings-slider-position-${props.typeId}`)

// ВНИМАНИЕ: вызываем createEmblaCarouselVue СРАЗУ, не в onMounted
const [emblaRef, emblaApi] = createEmblaCarouselVue(
    {
       align: 'start',
       containScroll: 'trimSnaps',
       dragFree: true,
    },
    [WheelGesturesPlugin()]
)

// Функция для сохранения текущей позиции
const saveScrollPosition = () => {
   if (emblaApi.value && process.client) {
      const scrollProgress = emblaApi.value.scrollProgress()
      sessionStorage.setItem(storageKey.value, scrollProgress.toString())
   }
}

// Функция для восстановления позиции
const restoreScrollPosition = () => {
   if (emblaApi.value && process.client) {
      const savedPosition = sessionStorage.getItem(storageKey.value)
      if (savedPosition !== null) {
         const progress = parseFloat(savedPosition)
         // Используем небольшую задержку для корректного восстановления позиции
         setTimeout(() => {
            emblaApi.value?.scrollTo(Math.round(progress * (emblaApi.value?.scrollSnapList().length - 1 || 0)))
         }, 100)
      }
   }
}

const scrollPrev = () => {
   emblaApi.value?.scrollPrev()
   saveScrollPosition()
}

const scrollNext = () => {
   emblaApi.value?.scrollNext()
   saveScrollPosition()
}

const handleOpenModal = (listingData: any) => {
   saveScrollPosition() // Сохраняем позицию перед открытием модального окна
   emit('open-modal', listingData)
}

// Отслеживаем изменения в API и настраиваем обработчики
watch(emblaApi, (api) => {
   if (api) {
      // Добавляем обработчик для сохранения позиции при скролле
      api.on('scroll', saveScrollPosition)
      api.on('settle', saveScrollPosition)
      
      // Восстанавливаем позицию после инициализации
      nextTick(() => {
         restoreScrollPosition()
      })
   }
})

// Восстанавливаем позицию когда данные загружены
watch(() => props.isLoaded, (isLoaded) => {
   if (isLoaded && emblaApi.value) {
      nextTick(() => {
         restoreScrollPosition()
      })
   }
})

onMounted(() => {
   // Восстанавливаем позицию при монтировании компонента
   if (emblaApi.value) {
      restoreScrollPosition()
   }
})

onBeforeUnmount(() => {
   // Сохраняем позицию перед размонтированием
   saveScrollPosition()
   
   // Очищаем обработчики событий
   if (emblaApi.value) {
      emblaApi.value.off('scroll', saveScrollPosition)
      emblaApi.value.off('settle', saveScrollPosition)
   }
})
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
                @click="saveScrollPosition"
            >
               <ListingItemSmall
                   class="listings-swiper__listing"
                   :listing="listing"
                   mobile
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