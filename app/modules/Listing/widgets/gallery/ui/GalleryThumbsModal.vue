<script setup lang="ts">
  import { useListingGallery } from '~/modules/Listing/features/listing-gallery';
  import GalleryToolbar from '~/modules/Listing/widgets/gallery/ui/GalleryToolbar.vue';
  const { currentPhoto, galleyThumbsModalIsOpen, previewPhotos: photos } = useListingGallery();

  function openGalleryModal(index: number) {
    currentPhoto.value.index = index;
    currentPhoto.value.modal = true;
  }
</script>

<template>
  <v-dialog v-model="galleyThumbsModalIsOpen" scrollable fullscreen>
    <v-card rounded="0">
      <GalleryToolbar class="fixed top-0" @on-close="galleyThumbsModalIsOpen = false" />
      <div class="wrapper gallery-thumbs">
        <img
          v-for="(photo, index) of photos"
          :key="index"
          loading="lazy"
          :src="photo.url"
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
    padding: 102px 0 32px 0;

    @media screen and (max-width: 650px) {
      padding: 80px 0 32px 0;
      gap: 8px;
      grid-template-columns: repeat(2, 1fr);
    }
  }

  .gallery__img {
    width: 100%;
    height: 267px;
    object-fit: cover;
    @media screen and (max-width: 650px) {
      height: 180px;
    }
  }
</style>
