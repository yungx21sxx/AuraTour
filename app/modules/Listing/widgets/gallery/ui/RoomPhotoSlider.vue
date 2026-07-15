<template>
  <swiper
    slides-per-view="auto"
    :navigation="true"
    :scrollbar="{
      enabled: true,
      // dragClass: 'room-slider__scrollbar',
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
    class="room-slider"
    @swiper="getSwiperInstance"
  >
    <swiper-slide
      v-for="(photo, index) in photos"
      :key="index"
      class="room-slider__slide"
      :virtual-index="index"
      @click="openGalleryModal(roomId, index)"
    >
      <img
        class="room-slider__img room-slider__img--fixed"
        :src="photo.url"
        loading="lazy"
        :alt="photo.alt"
      />
    </swiper-slide>
  </swiper>
</template>

<script setup lang="ts">
  // Import Swiper Vue.js components
  import { FreeMode, Mousewheel, Navigation, Pagination, Scrollbar } from 'swiper/modules';
  import { Swiper, SwiperSlide } from 'swiper/vue';

  import type { ImageListType } from '#shared/types/response/alean.response';
  import useGallery from '~/modules/Listing/entities/listing/model/useGallery';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import type { PhotoResponse } from '#shared/types/response/listing.response';

  const { isMobile } = useDevice();

  const { currentPhoto, galleyThumbsModalIsOpen } = useGallery();
  const modules = [Pagination, Navigation, Scrollbar, FreeMode, Scrollbar, Mousewheel];

  function openGalleryModal(roomId: number, photoIndex: number) {
    currentPhoto.value.room = { roomId, photoIndex };
    currentPhoto.value.modal = true;
  }

  const { listing, listingSourceType, aleanListing } = useListing();

  const {
    aleanPhotos = null,
    manualListingPhotos = null,
    sourceType = 'MANUAL',
    roomId,
  } = defineProps<{
    sourceType?: 'ALEAN' | 'MANUAL';
    aleanPhotos?: ImageListType;
    manualListingPhotos?: PhotoResponse[];
    roomId: number;
  }>();

  const photos = computed(() => {
    const isManual = sourceType === 'MANUAL';

    if (isManual) {
      return (manualListingPhotos ?? []).map((photo) => ({
        url: photo.urlFull,
        alt: listing.value.title,
      }));
    } else {
      return (aleanPhotos ?? []).map((photo) => ({
        url: photo.Url,
        alt: aleanListing.value.HotelName,
      }));
    }
  });

  const swiperController = ref();
  const getSwiperInstance = (swiper: { update: () => void; slideTo: (index: number) => void }) => {
    swiperController.value = swiper;
    swiperController.value.update();
  };

  watch(
    () => currentPhoto.value.index,
    (newIndex) => {
      if (swiperController.value && newIndex !== null) {
        swiperController.value.slideTo(newIndex);
      }
    },
  );

  onMounted(() => {});
</script>

<style lang="scss">
  .swiper-scrollbar-drag {
    @apply bg-md3-inversePrimary;
  }
  .action {
    margin-left: auto;
    @media screen and (max-width: 370px) {
      margin-left: 0;
    }
  }

  //.room-slider__img {
  //   will-change: transform;
  //}
  //.swiper-container {
  //   transform: none !important;
  //}

  .swiper-horizontal > .swiper-scrollbar,
  .swiper-scrollbar.swiper-scrollbar-horizontal {
    height: 10px !important;
  }

  .swiper-button-next:after,
  .swiper-button-prev:after {
    color: white !important;
    padding: 16px;
  }

  .room-slider {
    width: 100%;
    max-width: 100%;
    max-height: 100vh;
    min-width: 0;
    min-height: 0;
    height: 350px;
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
      width: calc(100vw - 42px);
      height: 250px;
      &__img {
        //height: 300px !important;

        width: calc(100vw - 42px);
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
