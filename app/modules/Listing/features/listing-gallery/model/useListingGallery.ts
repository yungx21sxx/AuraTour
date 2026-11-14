// Состояние галереи живёт рядом со страницей, не в Pinia.
// Списки фото собираются один раз из документа: превью и полноэкранный режим
// отличаются только тем, открыт ли кадр конкретной комнаты.

import type { ComputedRef, InjectionKey, Ref } from 'vue';
import useListing from '~/modules/Listing/entities/listing/model/useListing';
import {
  listingFullscreenPhotos,
  listingGalleryId,
  listingGalleryTitle,
  listingPreviewPhotos,
} from '~/modules/Listing/features/listing-gallery/model/listingGalleryPhotos';

export interface CurrentPhoto {
  index: number;
  modal: boolean;
  room: {
    roomId: number;
    photoIndex: number;
  } | null;
}

interface ListingGallery {
  currentPhoto: Ref<CurrentPhoto>;
  galleyThumbsModalIsOpen: Ref<boolean>;
  previewPhotos: ComputedRef<ReturnType<typeof listingPreviewPhotos>>;
  fullscreenPhotos: ComputedRef<ReturnType<typeof listingFullscreenPhotos>>;
  title: ComputedRef<string>;
  listingId: ComputedRef<number>;
}

const listingGalleryKey: InjectionKey<ListingGallery> = Symbol('listing-gallery');

export function provideListingGallery() {
  const { document } = useListing();
  const currentPhoto = ref<CurrentPhoto>({
    index: 0,
    modal: false,
    room: null,
  });
  const galleyThumbsModalIsOpen = ref(false);
  const previewPhotos = computed(() => listingPreviewPhotos(document.value));
  const fullscreenPhotos = computed(() =>
    listingFullscreenPhotos(document.value, currentPhoto.value.room?.roomId ?? null),
  );
  const title = computed(() => listingGalleryTitle(document.value));
  const listingId = computed(() => listingGalleryId(document.value));
  const gallery: ListingGallery = {
    currentPhoto,
    galleyThumbsModalIsOpen,
    previewPhotos,
    fullscreenPhotos,
    title,
    listingId,
  };

  provide(listingGalleryKey, gallery);

  return gallery;
}

export function useListingGallery() {
  const gallery = inject(listingGalleryKey);

  if (!gallery) {
    throw new Error('Галерея объекта не подключена');
  }

  return gallery;
}
