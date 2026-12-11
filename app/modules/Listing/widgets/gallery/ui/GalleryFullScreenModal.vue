<script setup lang="ts">
import type { Swiper as SwiperInstance } from 'swiper'
import { FreeMode, Keyboard, Zoom } from 'swiper/modules'
import { Swiper, SwiperSlide } from 'swiper/vue'
import AppModal from '~/common/ui/base/AppModal.vue'
import { useListingGallery } from '~/modules/Listing/features/listing-gallery'
import GalleryToolbar from '~/modules/Listing/widgets/gallery/ui/GalleryToolbar.vue'
import 'swiper/css'
import 'swiper/css/free-mode'
import 'swiper/css/zoom'

const gallery = useListingGallery()
const photos = computed(() => gallery.fullscreenPhotos.value)
const title = computed(() => gallery.title.value)
const activeIndex = ref(0)
const mainSwiper = ref<SwiperInstance | null>(null)
const thumbsSwiper = ref<SwiperInstance | null>(null)
const mainModules = [Zoom, Keyboard]
const thumbsModules = [FreeMode]

const modalOpen = computed({
  get: () => gallery.currentPhoto.value.modal,
  set: (value: boolean) => {
    if (!value)
      closeModal()
  }
})

const swiperKey = computed(
  () => `${gallery.currentPhoto.value.room?.roomId ?? 'listing'}-${photos.value.length}`
)

function openedIndex() {
  const photo = gallery.currentPhoto.value
  return photo.room ? photo.room.photoIndex : photo.index
}

function markLoaded(event: Event) {
  const image = event.target
  if (image instanceof HTMLImageElement)
    image.classList.add('loaded')
}

function slideMain(index: number) {
  const swiper = mainSwiper.value
  const last = photos.value.length - 1
  if (!swiper || swiper.destroyed || last < 0)
    return

  const next = Math.min(Math.max(index, 0), last)
  const result = swiper.slideTo(next, 0) as unknown
  if (result instanceof Promise)
    result.catch(() => {})
}

function onMainSwiper(swiper: SwiperInstance) {
  mainSwiper.value = swiper
  const index = openedIndex()
  activeIndex.value = index
  slideMain(index)
  thumbsSwiper.value?.slideTo(index, 0)
}

function onSlideChange(swiper: SwiperInstance) {
  activeIndex.value = swiper.activeIndex
  thumbsSwiper.value?.slideTo(swiper.activeIndex)
}

function closeModal() {
  if (mainSwiper.value && !gallery.currentPhoto.value.room)
    gallery.currentPhoto.value.index = mainSwiper.value.activeIndex

  gallery.currentPhoto.value.room = null
  gallery.currentPhoto.value.modal = false
}

function showPhoto(index: number) {
  activeIndex.value = index
  slideMain(index)
  thumbsSwiper.value?.slideTo(index)
}
</script>

<template>
  <AppModal v-model:open="modalOpen" bare fullscreen mode="modal">
    <div class="flex h-dvh flex-col bg-neutral-50">
      <GalleryToolbar @on-close="closeModal" />
      <div v-if="photos.length" class="flex min-h-0 flex-1 flex-col">
        <div class="relative min-h-0 flex-1">
          <Swiper
            :key="`main-${swiperKey}`"
            class="h-full w-full"
            :modules="mainModules"
            :zoom="true"
            :keyboard="{ enabled: true, onlyInViewport: false }"
            @swiper="onMainSwiper"
            @slide-change="onSlideChange"
          >
            <SwiperSlide
              v-for="(photo, index) in photos"
              :key="photo.id ?? index"
              class="h-full"
            >
              <div class="swiper-zoom-container">
                <img
                  v-if="Math.abs(index - activeIndex) <= 1"
                  class="gallery-full__img"
                  :src="photo.urlFull"
                  :alt="title"
                  decoding="async"
                  @load="markLoaded"
                >
                <div
                  v-if="Math.abs(index - activeIndex) <= 1"
                  class="gallery-full__preloader"
                />
              </div>
            </SwiperSlide>
          </Swiper>
          <button
            type="button"
            aria-label="Предыдущее фото"
            class="absolute top-1/2 left-3 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-secondary-900 shadow-sm"
            @click="showPhoto(activeIndex - 1)"
          >
            <UIcon name="i-lucide-chevron-left" class="size-5" />
          </button>
          <button
            type="button"
            aria-label="Следующее фото"
            class="absolute top-1/2 right-3 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-secondary-900 shadow-sm"
            @click="showPhoto(activeIndex + 1)"
          >
            <UIcon name="i-lucide-chevron-right" class="size-5" />
          </button>
          <p class="pointer-events-none absolute bottom-3 left-0 z-10 w-full text-center text-sm text-orange-300">
            {{ activeIndex + 1 }} / {{ photos.length }}
          </p>
        </div>
        <Swiper
          :key="`thumbs-${swiperKey}`"
          class="h-[86px] w-full shrink-0 px-3"
          :modules="thumbsModules"
          slides-per-view="auto"
          :space-between="10"
          free-mode
          watch-slides-progress
          @swiper="thumbsSwiper = $event"
        >
          <SwiperSlide
            v-for="(photo, index) in photos"
            :key="`thumb-${photo.id ?? index}`"
            class="!w-[90px]"
          >
            <button type="button" class="block py-3" @click="showPhoto(index)">
              <img
                class="h-[62px] w-[90px] rounded-xl object-cover ring-2"
                :class="index === activeIndex ? 'ring-orange-300' : 'ring-transparent'"
                :src="photo.urlMin"
                loading="lazy"
                alt=""
              >
            </button>
          </SwiperSlide>
        </Swiper>
      </div>
    </div>
  </AppModal>
</template>

<style scoped>
.gallery-full__img {
  height: 100%;
  width: 100%;
  object-fit: contain;
  opacity: 0;
  transition: opacity 0.5s ease-in-out;
}

.gallery-full__img.loaded {
  opacity: 1;
}

.gallery-full__img.loaded + .gallery-full__preloader {
  display: none;
}

.gallery-full__preloader {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 42px;
  height: 42px;
  margin: -21px 0 0 -21px;
  border: 3px solid rgba(112, 89, 255, 0.25);
  border-top-color: #7059ff;
  border-radius: 50%;
  animation: gallery-full-spin 0.8s linear infinite;
}

@keyframes gallery-full-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
