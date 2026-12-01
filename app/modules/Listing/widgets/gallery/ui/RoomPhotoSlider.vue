<script setup lang="ts">
  import type { ImageListType } from '#shared/types/response/alean.response';
  import type { PhotoResponse } from '#shared/types/response/listing.response';
  import { useListingGallery } from '~/modules/Listing/features/listing-gallery';

  type CarouselExpose = {
    emblaApi?: {
      scrollTo: (index: number) => void;
    };
  };

  const props = withDefaults(
    defineProps<{
      sourceType?: 'ALEAN' | 'MANUAL';
      aleanPhotos?: ImageListType;
      manualListingPhotos?: PhotoResponse[];
      roomId: number;
    }>(),
    {
      sourceType: 'MANUAL',
    },
  );

  const device = useDevice();
  const gallery = useListingGallery();
  const carousel = useTemplateRef<CarouselExpose>('carousel');

  const photos = computed(() => {
    const alt = gallery.title.value;

    if (props.sourceType === 'MANUAL') {
      return (props.manualListingPhotos ?? []).map((photo) => ({
        url: photo.urlFull,
        alt,
      }));
    }

    return (props.aleanPhotos ?? []).map((photo) => ({
      url: photo.Url,
      alt,
    }));
  });

  const dragFree = computed(() => !device.isMobile);

  function openGallery(index: number) {
    gallery.currentPhoto.value.room = { roomId: props.roomId, photoIndex: index };
    gallery.currentPhoto.value.modal = true;
  }

  watch(
    () => gallery.currentPhoto.value.index,
    (index) => {
      const room = gallery.currentPhoto.value.room;

      if (!room || room.roomId !== props.roomId || index == null) {
        return;
      }

      carousel.value?.emblaApi?.scrollTo(index);
    },
  );
</script>

<template>
  <UCarousel
    v-if="photos.length"
    ref="carousel"
    :items="photos"
    arrows
    align="start"
    :drag-free="dragFree"
    wheel-gestures
    :prev="{ color: 'neutral', variant: 'solid', size: 'sm' }"
    :next="{ color: 'neutral', variant: 'solid', size: 'sm' }"
    :ui="{
      root: 'h-[250px] w-full min-w-0 max-w-none sm:h-[350px]',
      viewport: 'h-full',
      container: 'ms-0 h-full gap-4',
      item: 'basis-[250px] ps-0 sm:basis-[350px]',
      prev: 'start-2 sm:start-2',
      next: 'end-2 sm:end-2',
    }"
  >
    <template #default="{ item, index }">
      <button type="button" class="block h-[250px] w-[250px] sm:h-[350px] sm:w-[350px]" @click="openGallery(index)">
        <img
          class="h-full w-full rounded-xl object-cover"
          :src="item.url"
          :alt="item.alt"
          loading="lazy"
        />
      </button>
    </template>
  </UCarousel>
</template>
