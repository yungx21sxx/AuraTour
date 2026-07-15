import { storeToRefs } from 'pinia';

import { useGalleryStore } from '~/modules/Listing/entities/listing/model/useGalleryStore';

export default function useGallery() {
  const galleryStore = useGalleryStore();

  return {
    ...storeToRefs(galleryStore),
    resetGalleryState: galleryStore.resetGalleryState,
  };
}
