<script setup lang="ts">
  import useGallery from '~/modules/Listing/entities/listing/model/useGallery';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import { mdiChevronLeft, mdiHeartOutline, mdiShareVariant } from '@mdi/js';
  import GalleryToolbar from '~/modules/Listing/widgets/gallery/ui/GalleryToolbar.vue';
  const { currentPhoto, galleyThumbsModalIsOpen } = useGallery();
  const { listing, aleanListing, listingSourceType } = useListing();

  const photos = computed(() => {
    if (listingSourceType.value === 'MANUAL') {
      return listing.value.photos.map((photo) => ({
        url: photo.urlFull,
        alt: listing.value.title,
      }));
    } else {
      return aleanListing.value.HotelImageList?.map((photo) => ({
        url: photo.Url,
        alt: aleanListing.value.HotelName,
      }));
    }
  });

  function openGalleryModal(index: number) {
    currentPhoto.value.index = index;
    currentPhoto.value.modal = true;
  }
</script>

<template>
  <v-dialog v-model="galleyThumbsModalIsOpen" fullscreen>
    <GalleryToolbar @on-close="galleyThumbsModalIsOpen = false" />
    <v-card rounded="0">
      <div class="wrapper gallery-thumbs">
        <v-img
          v-for="(photo, index) of photos"
          :key="index"
          :src="photo.url"
          cover
          aspect-ratio="1"
          class="gallery__img"
          @click="openGalleryModal(index)"
        />
      </div>
    </v-card>
  </v-dialog>
</template>

<style scoped lang="scss">
  .gallery-thumbs {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
    gap: 16px;
    align-items: center;

    @media screen and (max-width: 650px) {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  .gallery__img {
    width: 100%;
    height: auto;
    max-height: 267px;
    object-position: center;
    @media screen and (max-width: 650px) {
      max-height: 180px;
    }
  }
</style>
