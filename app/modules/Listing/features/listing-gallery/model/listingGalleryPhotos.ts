// Фото для превью и полноэкранного режима собираются из документа в одном месте.
// Компоненты галереи больше не выбирают источник каждый сам.

import type { ListingDocument } from '~/modules/Listing/entities/listing/model/useListingStore';

export interface ListingPreviewPhoto {
  url: string;
  alt: string;
}

export function listingPreviewPhotos(
  currentDocument: ListingDocument | null,
): ListingPreviewPhoto[] {
  if (!currentDocument) {
    return [];
  }

  if (currentDocument.source === 'MANUAL') {
    return currentDocument.listing.photos.map((photo) => ({
      url: photo.urlFull,
      alt: currentDocument.listing.title,
    }));
  }

  return (currentDocument.listing.HotelImageList ?? []).map((photo) => ({
    url: photo.Url,
    alt: currentDocument.listing.HotelName,
  }));
}

export function listingFullscreenPhotos(
  currentDocument: ListingDocument | null,
  roomId: number | null,
) {
  if (!currentDocument) {
    return [];
  }

  if (currentDocument.source === 'MANUAL') {
    if (roomId != null) {
      return currentDocument.listing.rooms.find((room) => room.id === roomId)?.photos ?? [];
    }

    return currentDocument.listing.photos;
  }

  const alt = currentDocument.listing.HotelName;

  if (roomId != null) {
    const room = currentDocument.listing.RoomCategoryList.find((item) => item.id === roomId);

    return (room?.RoomImageList ?? []).map((photo) => ({
      id: photo.Index,
      urlFull: photo.Url,
      urlMin: photo.Url,
      index: photo.Index,
      alt,
    }));
  }

  return (currentDocument.listing.HotelImageList ?? []).map((photo) => ({
    id: photo.Index,
    urlFull: photo.Url,
    urlMin: photo.Url,
    index: photo.Index,
    alt,
  }));
}

export function listingGalleryTitle(currentDocument: ListingDocument | null) {
  if (!currentDocument) {
    return '';
  }

  return currentDocument.source === 'MANUAL'
    ? currentDocument.listing.title
    : currentDocument.listing.HotelName;
}

export function listingGalleryId(currentDocument: ListingDocument | null) {
  return currentDocument?.listing.id ?? 0;
}
