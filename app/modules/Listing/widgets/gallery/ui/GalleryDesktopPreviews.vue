<template>
  <swiper
    slides-per-view="auto"
    :navigation="true"
    :scrollbar="{
      enabled: true,
      // dragClass: 'swiper-multiply__scrollbar',
      draggable: true,
      dragSize: isMobile ? 40 : 'auto',
    }"
    :mousewheel="{
      forceToAxis: true,
      releaseOnEdges: true,
      sensitivity: 1,
    }"
    :free-mode="{
      enabled: !isMobile,
    }"
    :lazy="true"
    :modules="modules"
    class="swiper-multiply"
    @swiper="getSwiperInstance"
  >
    <swiper-slide
      v-for="(photo, index) in photos"
      :key="index"
      class="swiper-multiply__slide"
      :virtual-index="index"
      @click="openGalleryModal(index)"
    >
      <img
        class="swiper-multiply__img swiper-multiply__img--fixed"
        :src="photo.url"
        loading="lazy"
        :alt="photo.alt"
      />
    </swiper-slide>
  </swiper>
  <div class="swiper-multiply__footer mb-4">
    <div class="btns">
      <UButton
        color="neutral"
        variant="soft"
        square
        aria-label="Назад"
        @click="swiperController.slidePrev()"
      >
        <UIcon name="i-lucide-arrow-left" class="size-[22px]" />
      </UButton>
      <UButton
        color="neutral"
        variant="soft"
        square
        aria-label="Вперёд"
        @click="swiperController.slideNext()"
      >
        <UIcon name="i-lucide-arrow-right" class="size-[22px]" />
      </UButton>
    </div>

    <div class="action">
      <UButton variant="outline" color="primary" @click="galleyThumbsModalIsOpen = true">
        <template #leading>
          <UIcon name="i-lucide-image" class="size-5" />
        </template>
        Показать все фото
      </UButton>
    </div>
  </div>
</template>

<script setup lang="ts">
  // Import Swiper Vue.js components
  import { FreeMode, Mousewheel, Navigation, Pagination, Scrollbar } from 'swiper/modules';
  import { Swiper, SwiperSlide } from 'swiper/vue';
  import 'swiper/css';
  import 'swiper/css/free-mode';
  import 'swiper/css/navigation';
  import 'swiper/css/scrollbar';

  import 'swiper/css/mousewheel';

  import { useListingGallery } from '~/modules/Listing/features/listing-gallery';

  const { isMobile } = useDevice();

  const { currentPhoto, galleyThumbsModalIsOpen, previewPhotos: photos } = useListingGallery();
  const modules = [Pagination, Navigation, Scrollbar, FreeMode, Scrollbar, Mousewheel];

  function openGalleryModal(index: number) {
    currentPhoto.value.index = index;
    currentPhoto.value.room = null;
    currentPhoto.value.modal = true;
  }

  const swiperController = ref();
  const getSwiperInstance = (swiper: {
    slidePrev: () => void;
    slideNext: () => void;
    slideTo: (index: number) => void;
  }) => {
    swiperController.value = swiper;
  };

  watch(
    () => currentPhoto.value.index,
    (newIndex) => {
      if (swiperController.value && newIndex !== null) {
        swiperController.value.slideTo(newIndex);
      }
    },
  );
</script>

<style lang="scss">
  .swiper-scrollbar-drag {
    background: #aac7ff !important;
  }
  .action {
    margin-left: auto;
    @media screen and (max-width: 370px) {
      margin-left: 0;
    }
  }

  .swiper-multiply__img {
    will-change: transform;
  }
  .swiper-container {
    transform: none !important;
  }

  .swiper-horizontal > .swiper-scrollbar,
  .swiper-scrollbar.swiper-scrollbar-horizontal {
    height: 10px !important;
  }

  .swiper-button-next,
  .swiper-button-prev {
    color: white;
  }

  .swiper-multiply {
    height: 450px;
    border-radius: 12px;
    .swiper-scrollbar-drag {
      //background: rgba(white, .9) !important;
      height: 10px !important;
    }

    &__slide {
      width: fit-content !important;
      display: flex !important;
      aspect-ratio: 1/1 !important;
      justify-content: center !important;
      align-items: center !important;
      &:not(:last-child) {
        margin-right: 16px !important;
      }
    }

    &__img {
      display: block;
      height: 100%;
      object-fit: cover;
      aspect-ratio: 1/1 !important;
      &--fixed {
        object-fit: cover;
        aspect-ratio: 1/1;
      }
    }

    &__footer {
      display: flex;
      align-items: center;
      gap: 16px;
      margin-top: 16px;
      @media screen and (max-width: 370px) {
        flex-direction: column;
        align-items: flex-start;
      }
    }

    @media screen and (max-width: 500px) {
      height: 320px;
      width: calc(100vw - 32px);
      &__img {
        //height: 300px !important;
        width: calc(100vw - 32px);
        object-fit: cover !important;
      }
    }
  }

  .btns {
    display: flex;
    align-items: center;
    gap: 16px;
  }
</style>
