<template>
  <div class="gallery">
    <swiper
      :space-between="16"
      :navigation="true"
      :style="{
        '--swiper-navigation-color': '#fff',
        '--swiper-pagination-color': '#fff',
      }"
      :pagination="{
        type: 'fraction',
      }"
      :modules="[Pagination, Navigation, Scrollbar, Thumbs, Virtual]"
      :virtual="true"
      class="main-slider"
      :lazy="true"
      @swiper="getSwiperInstance"
    >
      <swiper-slide
        v-for="(photo, index) in photos"
        :key="index"
        class="main-slider__slide"
        :virtual-index="index"
        @click="openGalleryModal(index)"
      >
        <img
          loading="lazy"
          style="object-fit: cover"
          :alt="photo.alt"
          class="main-slider__img"
          :src="photo.url"
          @load="(event) => (event.target as HTMLImageElement | null)?.classList.add('loaded')"
        />
        <div class="swiper-lazy-preloader"></div>
      </swiper-slide>
    </swiper>
    <div style="display: flex; justify-content: center; padding: 16px">
      <v-btn
        variant="outlined"
        max-width="300px"
        width="100%"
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
  import { Navigation, Pagination, Scrollbar, Thumbs, Virtual } from 'swiper/modules';
  import { Swiper, SwiperSlide } from 'swiper/vue';
  import 'swiper/css';
  import 'swiper/css/free-mode';
  import 'swiper/css/navigation';
  import 'swiper/css/thumbs';
  import 'swiper/css/virtual';
  import { mdiImage } from '@mdi/js';

  import useGallery from '~/modules/Listing/entities/listing/model/useGallery';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

  const { currentPhoto, galleyThumbsModalIsOpen } = useGallery();

  function openGalleryModal(index: number) {
    currentPhoto.value.index = index;
    currentPhoto.value.room = null;
    currentPhoto.value.modal = true;
  }

  const { listing, listingSourceType, aleanListing } = useListing();

  const photos = computed(() => {
    const isManual = listingSourceType.value === 'MANUAL';

    if (isManual) {
      return (
        listing.value?.photos.map((photo) => ({
          url: photo.urlFull,
          alt: listing.value?.title ?? '',
        })) ?? []
      );
    }

    return isManual
      ? []
      : (aleanListing.value?.HotelImageList?.map((photo) => ({
          url: photo.Url,
          alt: aleanListing.value?.HotelName ?? '',
        })) ?? []);
  });

  const swiperController = ref<{ slideTo: (index: number) => void } | null>(null);

  const getSwiperInstance = (swiper: { slideTo: (index: number) => void }) => {
    swiperController.value = swiper;
  };

  //Срабаьывает в момент открытия и закрытия модального окна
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
  .main-slider .swiper-button-next:after,
  .main-slider .swiper-button-prev:after {
    color: #ffffff !important;
    padding: 16px;
  }
  .main-slider .swiper-pagination-fraction {
    color: #ffffff !important;
  }
  .actions {
    position: relative;
    height: 100%;
  }
  .gallery {
    display: grid;
    margin-bottom: 16px;
    position: relative;
    &__btn1 {
      position: absolute;
      right: 16px;
      top: 16px;
      z-index: 10;
    }

    @media screen and (max-width: 630px) {
      margin: 20px -16px;
    }
  }
  .main-slider {
    width: 100%;
    height: 450px;

    &__slide {
      width: 100%;
      cursor: zoom-in;
    }

    &__img {
      width: 100%;
      height: 100%;
      border-radius: 12px;
      object-fit: cover;
      object-position: center;
      //opacity: 0;
      transition: opacity 0.5s ease-in-out;

      &.loaded {
        opacity: 1;
      }
      @media screen and (max-width: 630px) {
        border-radius: 0;
      }
    }

    @media screen and (max-width: 500px) {
      height: 300px;

      &__img {
        height: 300px !important;
      }
    }
  }
  .swiper-slide-thumb-active .thumbs__img {
    border: 2px solid #7059ff;
  }

  .thumbs {
    margin-top: 16px;
    width: 100%;
    box-sizing: border-box;
  }

  .swiper-pagination-fraction {
    color: #ffffff;
  }

  .thumbs__slide {
    width: 90px;
    height: 65px;
  }
  .thumbs__img {
    border-radius: 12px;
    border: 2px solid rgba(0, 0, 0, 0);
    width: 85px;
    height: 60px;
    //object-fit: cover;
  }

  .btns {
    display: flex;
    align-items: center;
    gap: 16px;
  }
</style>
