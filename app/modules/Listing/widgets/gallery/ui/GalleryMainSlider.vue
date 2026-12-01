<script setup lang="ts">
  import type { Swiper as SwiperInstance } from 'swiper';
  import { Navigation, Pagination, Virtual } from 'swiper/modules';
  import { Swiper, SwiperSlide } from 'swiper/vue';
  import { useListingGallery } from '~/modules/Listing/features/listing-gallery';
  import 'swiper/css';
  import 'swiper/css/navigation';
  import 'swiper/css/pagination';
  import 'swiper/css/virtual';

  const gallery = useListingGallery();
  const photos = computed(() => gallery.previewPhotos.value);
  const swiperController = ref<SwiperInstance | null>(null);
  const modules = [Pagination, Navigation, Virtual];

  function openGallery(index: number) {
    gallery.currentPhoto.value.index = index;
    gallery.currentPhoto.value.room = null;
    gallery.currentPhoto.value.modal = true;
  }

  function onSwiper(swiper: SwiperInstance) {
    swiperController.value = swiper;
  }

  function markLoaded(event: Event) {
    const image = event.target;
    if (image instanceof HTMLImageElement) image.classList.add('loaded');
  }

  watch(
    () => gallery.currentPhoto.value.index,
    (index) => {
      if (index == null || gallery.currentPhoto.value.room || !swiperController.value) return;
      swiperController.value.slideTo(index);
    },
  );
</script>

<template>
  <div class="gallery">
    <Swiper
      v-if="photos.length"
      :modules="modules"
      :space-between="16"
      navigation
      virtual
      :pagination="{ type: 'fraction' }"
      :style="{
        '--swiper-navigation-color': '#fff',
        '--swiper-pagination-color': '#fff',
      }"
      class="main-slider"
      @swiper="onSwiper"
    >
      <SwiperSlide
        v-for="(photo, index) in photos"
        :key="index"
        :virtual-index="index"
        class="main-slider__slide"
        @click="openGallery(index)"
      >
        <img
          loading="lazy"
          class="main-slider__img"
          :src="photo.url"
          :alt="photo.alt"
          @load="markLoaded"
        />
      </SwiperSlide>
    </Swiper>
    <div class="flex justify-center py-4">
      <UButton
        variant="outline"
        color="primary"
        class="w-full max-w-[300px]"
        @click="gallery.galleyThumbsModalIsOpen.value = true"
      >
        <template #leading>
          <UIcon name="i-lucide-image" class="size-5" />
        </template>
        Показать все фото
      </UButton>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .gallery {
    position: relative;
    margin-bottom: 16px;

    @media screen and (max-width: 630px) {
      margin: 20px -16px;
    }
  }

  .main-slider {
    width: 100%;
    height: 450px;

    @media screen and (max-width: 500px) {
      height: 300px;
    }
  }

  .main-slider__slide {
    width: 100%;
    cursor: zoom-in;
  }

  .main-slider__img {
    width: 100%;
    height: 100%;
    border-radius: 12px;
    object-fit: cover;
    object-position: center;
    transition: opacity 0.5s ease-in-out;

    @media screen and (max-width: 630px) {
      border-radius: 0;
    }

    @media screen and (max-width: 500px) {
      height: 300px;
    }
  }

  .main-slider :deep(.swiper-button-next::after),
  .main-slider :deep(.swiper-button-prev::after),
  .main-slider :deep(.swiper-pagination-fraction) {
    color: #fff;
  }

  .main-slider :deep(.swiper-button-next::after),
  .main-slider :deep(.swiper-button-prev::after) {
    padding: 16px;
  }
</style>
