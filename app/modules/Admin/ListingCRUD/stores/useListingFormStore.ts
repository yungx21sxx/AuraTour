import { defineStore } from 'pinia';

import type { Feature } from '@yandex/ymaps3-types';

import type { ListingCreateFormData } from '~/modules/Admin/ListingCRUD/types/form-data.types';
import type {
  InitialDataResponse,
  ListingFormInitialData,
  ListingOwnerData,
  ListingUpdateDataResponse,
  ManagerOption,
} from '#shared/types/response/listing-update-data.response';
import {
  clearListingFormDataStorage,
  createDefaultInitialData,
  createDefaultListingFormData,
  isRoomsListing,
  isWithOptionalRooms,
  mapUpdateDataToFormData,
  persistListingFormDataToStorage,
  restoreListingFormDataFromStorage,
  setAddressFromFeature,
} from '~/modules/Admin/ListingCRUD/utils/listingForm';

export const useListingFormStore = defineStore('admin-listing-form', () => {
  const formData = ref<ListingCreateFormData>(createDefaultListingFormData());
  const initialData = ref<ListingFormInitialData>(createDefaultInitialData());
  const ownerData = ref<ListingOwnerData | null>(null);
  const errorMessages = ref<string[]>([]);
  const isLoading = ref(false);
  const listingToUpdateId = ref<number | null>(null);
  const manualListingId = ref<number | null>(null);

  const isHotelListing = computed(() =>
    isRoomsListing(formData.value.typeId, formData.value.hasRooms),
  );
  const canChooseRooms = computed(() => isWithOptionalRooms(formData.value.typeId));

  function resetState() {
    formData.value = createDefaultListingFormData();
    initialData.value = createDefaultInitialData();
    ownerData.value = null;
    errorMessages.value = [];
    isLoading.value = false;
    listingToUpdateId.value = null;
    manualListingId.value = null;
  }

  function setInitialData(baseInitialData: InitialDataResponse, managers: ManagerOption[]) {
    initialData.value = {
      ...baseInitialData,
      managers,
    };
  }

  function applyUpdateData(updateData: ListingUpdateDataResponse) {
    const mappedState = mapUpdateDataToFormData(updateData);

    formData.value = mappedState.formData;
    ownerData.value = mappedState.ownerData;
    listingToUpdateId.value = mappedState.listingToUpdateId;
    manualListingId.value = mappedState.manualListingId;
  }

  function setAddress(address: Feature) {
    setAddressFromFeature(formData.value, address);
  }

  function setOwner(owner: ListingOwnerData | null) {
    ownerData.value = owner;
    formData.value.ownerId = owner?.id ?? null;
  }

  function setManagerId(managerId: number | null) {
    formData.value.managerId = managerId;
  }

  function setErrorMessages(messages: string[]) {
    errorMessages.value = [...messages];
  }

  function clearErrorMessages() {
    errorMessages.value = [];
  }

  function restoreDraft() {
    const restoredDraft = restoreListingFormDataFromStorage();
    if (!restoredDraft) {
      return false;
    }

    formData.value = restoredDraft;
    return true;
  }

  function persistDraft() {
    persistListingFormDataToStorage(formData.value);
  }

  function clearDraft() {
    clearListingFormDataStorage();
  }

  return {
    formData,
    initialData,
    ownerData,
    errorMessages,
    isLoading,
    listingToUpdateId,
    manualListingId,
    isHotelListing,
    canChooseRooms,
    resetState,
    setInitialData,
    applyUpdateData,
    setAddress,
    setOwner,
    setManagerId,
    setErrorMessages,
    clearErrorMessages,
    restoreDraft,
    persistDraft,
    clearDraft,
  };
});
