import { storeToRefs } from 'pinia';

import { useTelegram } from '~/common/lib/useTelegram';
import { useListingFormStore } from '~/modules/Admin/ListingCRUD/stores/useListingFormStore';
import type {
  InitialDataResponse,
  ManagerOption,
} from '#shared/types/response/listing-update-data.response';
import {
  buildListingPayload,
  type ListingUserRole,
} from '~/modules/Admin/ListingCRUD/utils/listingForm';
import { apiFetch } from '~/common/api/client';

function scrollToErrors() {
  if (!import.meta.client) {
    return;
  }

  window.scrollTo({
    top: document.body.scrollHeight,
    behavior: 'smooth',
  });
}

export default function useCreateListing() {
  const listingFormStore = useListingFormStore();
  const { sendListingValidationMassage } = useTelegram();

  async function fetchInitialData() {
    const [listingProperties, managers] = await Promise.all([
      $fetch<InitialDataResponse>('/api/listing/admin/create-initial-data'),
      $fetch<ManagerOption[]>('/api/users/load-managers'),
    ]);

    listingFormStore.setInitialData(listingProperties, managers);
  }

  async function initCreateListingForm() {
    listingFormStore.resetState();
    await fetchInitialData();
  }

  async function createListing(userRole: ListingUserRole, managerName?: string) {
    const { errors, payload } = buildListingPayload(
      listingFormStore.formData,
      userRole === 'ADMIN',
    );

    if (errors.length > 0 || !payload) {
      listingFormStore.setErrorMessages(errors);
      scrollToErrors();
      return null;
    }

    try {
      listingFormStore.isLoading = true;

      const listingResponse = await apiFetch<{ id: number }>('/api/listing/admin/create', {
        method: 'POST',
        body: payload,
        alerts: true,
      });

      if (['TOURIST', 'LANDLORD', 'MANAGER'].includes(userRole)) {
        await sendListingValidationMassage(
          'create',
          listingResponse.id,
          userRole === 'MANAGER' ? managerName : undefined,
        );
      }

      listingFormStore.clearDraft();
      await navigateTo({
        path: `/listing/${listingResponse.id}`,
      });

      return listingResponse;
    } catch (error) {
      console.error('Failed to create listing', error);
      listingFormStore.setErrorMessages(['Что-то пошло не так']);
      scrollToErrors();
      return null;
    } finally {
      listingFormStore.isLoading = false;
    }
  }

  return {
    ...storeToRefs(listingFormStore),
    fetchInitialData,
    initCreateListingForm,
    restoreDraft: listingFormStore.restoreDraft,
    persistDraft: listingFormStore.persistDraft,
    clearDraft: listingFormStore.clearDraft,
    createListing,
  };
}
