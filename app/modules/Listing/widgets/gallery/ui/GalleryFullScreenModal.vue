<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
  import type { Swiper as SwiperInstance } from 'swiper';
  import { FreeMode, Virtual } from 'swiper/modules';
  import { Swiper, SwiperSlide } from 'swiper/vue';
  import { useListingGallery } from '~/modules/Listing/features/listing-gallery';
  import GalleryToolbar from '~/modules/Listing/widgets/gallery/ui/GalleryToolbar.vue';
  import 'swiper/css';
  import 'swiper/css/virtual';
  import 'swiper/css/free-mode';

  const gallery = useListingGallery();
  const photos = computed(() => gallery.fullscreenPhotos.value);
  const title = computed(() => gallery.title.value);
  const activeIndex = ref(0);
  const mainSwiper = ref<SwiperInstance | null>(null);
  const thumbsSwiper = ref<SwiperInstance | null>(null);
  const mainModules = [Virtual];
  const thumbsModules = [FreeMode];
  const mainVirtual = { enabled: true, addSlidesBefore: 1, addSlidesAfter: 1 };

  const modalOpen = computed({
    get: () => gallery.currentPhoto.value.modal,
    set: (value: boolean) => {
      if (!value) closeModal();
    },
  });

  const startIndex = computed(() => {
    const photo = gallery.currentPhoto.value;
    return photo.room ? photo.room.photoIndex : photo.index;
  });

  const swiperKey = computed(
    () => `${gallery.currentPhoto.value.room?.roomId ?? 'listing'}-${photos.value.length}`,
  );

  function scrollTo(index: number) {
    activeIndex.value = index;
    mainSwiper.value?.slideTo(index);
    thumbsSwiper.value?.slideTo(index);
  }

  function onMainSwiper(swiper: SwiperInstance) {
    mainSwiper.value = swiper;
    swiper.slideTo(startIndex.value, 0);
    activeIndex.value = startIndex.value;
  }

  function onSlideChange(swiper: SwiperInstance) {
    activeIndex.value = swiper.activeIndex;
    thumbsSwiper.value?.slideTo(swiper.activeIndex);
  }

  function closeModal() {
    if (mainSwiper.value && !gallery.currentPhoto.value.room) {
      gallery.currentPhoto.value.index = mainSwiper.value.activeIndex;
    }

    gallery.currentPhoto.value.room = null;
    gallery.currentPhoto.value.modal = false;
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
              :virtual="mainVirtual"
              :initial-slide="startIndex"
              :slides-per-view="1"
              @swiper="onMainSwiper"
              @slide-change="onSlideChange"
            >
              <SwiperSlide
                v-for="(photo, index) in photos"
                :key="`main-${index}`"
                :virtual-index="index"
                class="flex! h-full items-center justify-center"
              >
                <img class="h-full w-full object-contain" :src="photo.urlFull" :alt="title" />
              </SwiperSlide>
            </Swiper>
            <button
              type="button"
              aria-label="Предыдущее фото"
              class="absolute top-1/2 left-3 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-secondary-900 shadow-sm"
              @click="mainSwiper?.slidePrev()"
            >
              <UIcon name="i-lucide-chevron-left" class="size-5" />
            </button>
            <button
              type="button"
              aria-label="Следующее фото"
              class="absolute top-1/2 right-3 z-10 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-secondary-900 shadow-sm"
              @click="mainSwiper?.slideNext()"
            >
              <UIcon name="i-lucide-chevron-right" class="size-5" />
            </button>
            <p class="pointer-events-none absolute bottom-3 left-0 z-10 w-full text-center text-sm text-primary-700">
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
            @swiper="thumbsSwiper = $event"
          >
            <SwiperSlide v-for="(photo, index) in photos" :key="`thumb-${index}`" class="!w-[90px]">
              <button type="button" class="block py-3" @click="scrollTo(index)">
                <img
                  class="h-[62px] w-[90px] rounded-xl object-cover"
                  :class="index === activeIndex ? 'ring-2 ring-primary-700' : 'ring-2 ring-transparent'"
                  :src="photo.urlMin"
                  alt=""
                />
              </button>
            </SwiperSlide>
          </Swiper>
        </div>
      </div>
  </AppModal>
</template>
