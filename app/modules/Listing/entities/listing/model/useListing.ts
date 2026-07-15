import { storeToRefs } from 'pinia';

import { useListingStore } from '~/modules/Listing/entities/listing/model/useListingStore';

export default function useListing() {
  const listingStore = useListingStore();

  return {
    ...storeToRefs(listingStore),
    initListingData: listingStore.initListingData,
    updateListingPrices: listingStore.updateListingPrices,
    getAleanAvailability: listingStore.getAleanAvailability,
    clearListingData: listingStore.clearListingData,
  };
}
