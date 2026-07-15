<template>
  <v-dialog fullscreen :model-value="currentPhoto.modal" @update:model-value="updateModalState">
    <v-card border="0" rounded="0" style="height: 80svh">
      <GalleryToolbar @on-close="closeModal" />
      <div class="img-preview__wrapper">
        <client-only>
          <template v-if="currentPhoto.modal && photos && photos.length > 0">
            <swiper
              :key="`main-swiper-${currentPhoto.modal}`"
              :space-between="16"
              :navigation="true"
              :zoom="true"
              :style="{
                '--swiper-navigation-color': '#7059FF',
                '--swiper-pagination-color': '#7059FF',
              }"
              :pagination="{
                type: 'fraction',
              }"
              :lazy="true"
              :thumbs="thumbsOptions"
              :modules="[Zoom, Pagination, Navigation, Scrollbar, Thumbs, Virtual]"
              :virtual="true"
              class="img-preview"
              @swiper="getSwiperInstance"
              @_virtualUpdated="onVirtualUpdated"
            >
              <swiper-slide
                v-for="(photo, index) in photos"
                :key="`slide-${photo.id || index}-${currentPhoto.modal}`"
                class="img-preview__slide"
                :virtual-index="index"
              >
                <div class="swiper-zoom-container">
                  <img
                    loading="lazy"
                    :alt="listing?.title ?? ''"
                    class="img-preview__img"
                    :src="photo.urlFull"
                    @load="onImageLoad"
                  />
                  <div class="swiper-lazy-preloader"></div>
                </div>
              </swiper-slide>
            </swiper>

            <swiper
              :key="`thumbs-swiper-${currentPhoto.modal}`"
              :space-between="10"
              :slides-per-view="'auto'"
              :modules="[Navigation, Thumbs, FreeMode]"
              :free-mode="true"
              :watch-slides-progress="true"
              class="img-preview__thumbs"
              @swiper="setThumbsSwiper"
            >
              <swiper-slide
                v-for="(photo, index) in photos"
                :key="`thumb-${photo.id || index}-${currentPhoto.modal}`"
                class="img-preview__thumbs__slide"
              >
                <v-img cover class="thumbs__img" :src="photo.urlMin" />
              </swiper-slide>
            </swiper>
          </template>
        </client-only>
      </div>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
  import {
    FreeMode,
    Navigation,
    Pagination,
    Scrollbar,
    Thumbs,
    Virtual,
    Zoom,
  } from 'swiper/modules';
  import 'swiper/css';
  import 'swiper/css/pagination';
  import 'swiper/css/navigation';
  import 'swiper/css/thumbs';
  import 'swiper/css/zoom';
  import 'swiper/css/virtual';
  import { Swiper, SwiperSlide } from 'swiper/vue';
  import useGallery from '~/modules/Listing/entities/listing/model/useGallery';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import GalleryToolbar from '~/modules/Listing/widgets/gallery/ui/GalleryToolbar.vue';

  type SwiperInstance = {
    slideTo: (index: number, speed?: number) => void;
    activeIndex: number;
  };

  const { currentPhoto } = useGallery();
  const { listing, aleanListing, listingSourceType } = useListing();

  const swiperController = ref<SwiperInstance | null>(null);
  const thumbsSwiper = ref<SwiperInstance | null>(null);
  const thumbsOptions = computed(() => ({ swiper: thumbsSwiper.value as any }));

  const getSwiperInstance = (swiper: SwiperInstance) => {
    swiperController.value = swiper;

    // Устанавливаем начальный слайд после инициализации
    nextTick(() => {
      if (swiper && currentPhoto.value) {
        const currentPhotoIndex = currentPhoto.value.room
          ? currentPhoto.value.room.photoIndex
          : currentPhoto.value.index;
        swiper.slideTo(currentPhotoIndex, 0);
      }
    });
  };

  const setThumbsSwiper = (swiper: SwiperInstance) => {
    thumbsSwiper.value = swiper;
  };

  const onVirtualUpdated = () => {
    // Обработчик для события _virtualUpdated от Swiper
    // Это предотвращает предупреждение Vue
  };

  const onImageLoad = (e: Event) => {
    const target = e.target as HTMLImageElement;
    if (target) {
      target.classList.add('loaded');
    }
  };

  const updateModalState = (value: boolean) => {
    if (!value) {
      closeModal();
    }
  };

  const closeModal = () => {
    // Сохраняем текущий индекс перед закрытием
    if (swiperController.value && !currentPhoto.value.room) {
      currentPhoto.value.index = swiperController.value.activeIndex;
    }

    // Очищаем ссылки на Swiper
    swiperController.value = null;
    thumbsSwiper.value = null;

    // Закрываем модальное окно
    currentPhoto.value.room = null;
    currentPhoto.value.modal = false;
  };

  const photos = computed(() => {
    const isManual = listingSourceType.value === 'MANUAL';

    if (!currentPhoto.value) return [];

    if (isManual) {
      if (currentPhoto.value.room && listing.value?.rooms) {
        const room = listing.value.rooms.find(
          (room) => room.id === currentPhoto.value.room?.roomId,
        );
        return room?.photos || [];
      }
      return listing.value?.photos || [];
    } else {
      if (currentPhoto.value.room && aleanListing.value?.RoomCategoryList) {
        const room = aleanListing.value.RoomCategoryList.find(
          (room) => room.id === currentPhoto.value.room?.roomId,
        );
        return (
          room?.RoomImageList?.map((photo) => ({
            id: photo.Index,
            urlFull: photo.Url,
            urlMin: photo.Url,
            index: photo.Index,
            alt: aleanListing.value?.HotelName || '',
          })) || []
        );
      }
      return (
        aleanListing.value?.HotelImageList?.map((photo) => ({
          id: photo.Index,
          urlFull: photo.Url,
          urlMin: photo.Url,
          index: photo.Index,
          alt: aleanListing.value?.HotelName || '',
        })) || []
      );
    }
  });

  // Отслеживаем изменения currentPhoto только для навигации по слайдам
  watch(
    () => currentPhoto.value.index,
    (newIndex) => {
      if (swiperController.value && currentPhoto.value.modal && !currentPhoto.value.room) {
        nextTick(() => {
          swiperController.value?.slideTo(newIndex, 300);
        });
      }
    },
  );

  // Отслеживаем изменения room для переключения между галереями
  watch(
    () => currentPhoto.value.room,
    () => {
      if (swiperController.value && currentPhoto.value.modal) {
        nextTick(() => {
          const currentPhotoIndex = currentPhoto.value.room
            ? currentPhoto.value.room.photoIndex
            : currentPhoto.value.index;
          swiperController.value?.slideTo(currentPhotoIndex, 0);
        });
      }
    },
  );
</script>

<style lang="scss">
  .img-preview {
    height: calc(100dvh - 62px - 100px);
    width: 100%;

    .swiper-button-next:after,
    .swiper-button-prev:after {
      color: #7059ff !important;
    }

    &__wrapper {
      display: flex;
      gap: 16px;
      flex-direction: column;
      height: 100%;
      flex-grow: 1;
    }

    &__img {
      height: 100%;
      opacity: 0;
      transition: opacity 0.5s ease-in-out;

      &.loaded {
        opacity: 1;
      }
    }
  }

  .swiper-slide-thumb-active .thumbs__img {
    border: 2px solid #7059ff;
  }

  .img-preview__thumbs {
    width: 100% !important;
    margin: 0 8px;
    box-sizing: border-box;

    &__slide {
      width: 90px !important;
      height: 65px !important;
    }
  }

  .thumbs__img {
    border-radius: 12px;
    border: 2px solid rgba(0, 0, 0, 0);
    width: 90px !important;
    height: 62px !important;
    object-fit: cover;
  }

  .swiper-pagination-fraction {
    color: orange !important;
  }

  .btns {
    display: flex;
    align-items: center;
    gap: 16px;
  }
</style>
