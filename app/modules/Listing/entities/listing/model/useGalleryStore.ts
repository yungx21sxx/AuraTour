import { defineStore } from 'pinia';

export interface CurrentPhoto {
  index: number;
  modal: boolean;
  room: {
    roomId: number;
    photoIndex: number;
  } | null;
}

function createDefaultCurrentPhoto(): CurrentPhoto {
  return {
    index: 0,
    modal: false,
    room: null,
  };
}

export const useGalleryStore = defineStore('listing-gallery', () => {
  const currentPhoto = ref<CurrentPhoto>(createDefaultCurrentPhoto());
  const galleyThumbsModalIsOpen = ref(false);

  function resetGalleryState() {
    currentPhoto.value = createDefaultCurrentPhoto();
    galleyThumbsModalIsOpen.value = false;
  }

  return {
    currentPhoto,
    galleyThumbsModalIsOpen,
    resetGalleryState,
  };
});
