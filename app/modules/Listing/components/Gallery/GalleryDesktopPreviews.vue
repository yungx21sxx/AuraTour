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
      <v-btn
        aria-label="Left"
        :icon="mdiArrowLeft"
        variant="tonal"
        @click="swiperController.slidePrev()"
      ></v-btn>
      <v-btn
        aria-label="Right"
        :icon="mdiArrowRight"
        variant="tonal"
        @click="swiperController.slideNext()"
      ></v-btn>
    </div>

    <div class="action">
      <v-btn
        variant="outlined"
        class="gallery__btn"
        :prepend-icon="mdiImage"
        @click="galleyThumbsModalIsOpen = true"
        >Показать все фото</v-btn
      >
    </div>
  </div>
</template>

<script setup lang="ts">
  // Import Swiper Vue.js components
  import { Swiper, SwiperSlide } from 'swiper/vue';
  import {
    Scrollbar,
    FreeMode,
    Thumbs,
    Pagination,
    Navigation,
    Virtual,
    Mousewheel,
  } from 'swiper/modules';

  import { mdiArrowLeft, mdiArrowRight, mdiFullscreen, mdiImage, mdiViewGallery } from '@mdi/js';

  import 'swiper/css';

  import 'swiper/css/free-mode';
  import 'swiper/css/navigation';
  import 'swiper/css/scrollbar';

  import 'swiper/css/mousewheel';
  import useGallery from '~/modules/Listing/composables/useGallery';
  import useListing from '~/modules/Listing/composables/useListing';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';
  import BtnSecondary from '~/modules/Common/UI/BtnSecondary.vue';

  const { isMobile } = useDevice();

  const { currentPhoto, galleyThumbsModalIsOpen } = useGallery();
  const modules = [Pagination, Navigation, Scrollbar, FreeMode, Scrollbar, Mousewheel];

  function openGalleryModal(index: number) {
    currentPhoto.value.index = index;
    currentPhoto.value.room = null;
    currentPhoto.value.modal = true;
  }

  const { listing, listingSourceType, aleanListing } = useListing();

  const photos = computed(() => {
    const isManual = listingSourceType.value === 'MANUAL';
    return isManual
      ? listing.value.photos.map((photo) => ({
          url: photo.urlFull,
          alt: listing.value.title,
        }))
      : aleanListing.value.HotelImageList?.map((photo) => ({
          url: photo.Url,
          alt: aleanListing.value.HotelName,
        }));
  });

  const swiperController = ref();
  const getSwiperInstance = (swiper) => {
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

  .swiper-button-next:after,
  .swiper-button-prev:after {
    color: white !important;
    padding: 16px;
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
