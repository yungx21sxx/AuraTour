<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
  import { useListingGallery } from '~/modules/Listing/features/listing-gallery';

  const { currentPhoto, galleyThumbsModalIsOpen, previewPhotos: photos } = useListingGallery();

  function openGalleryModal(index: number) {
    currentPhoto.value.index = index;
    currentPhoto.value.modal = true;
  }
</script>

<template>
  <AppModal
    v-model:open="galleyThumbsModalIsOpen"
    title="Все фото"
    modal-class="w-[min(960px,calc(100vw-2rem))] max-w-none"
  >
    <div class="grid max-h-[70vh] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 sm:gap-3">
      <button
        v-for="(photo, index) of photos"
        :key="index"
        type="button"
        class="overflow-hidden rounded-xl"
        @click="openGalleryModal(index)"
      >
        <img :src="photo.url" alt="" class="aspect-[4/3] w-full object-cover" loading="lazy" />
      </button>
    </div>
  </AppModal>
</template>
