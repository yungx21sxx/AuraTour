import { storeToRefs } from 'pinia';

import { useTelegram } from '~/common/lib/useTelegram';
import { useListingFormStore } from '~/modules/Admin/ListingCRUD/stores/useListingFormStore';
import type {
  InitialDataResponse,
  ListingUpdateDataResponse,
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

export default function useUpdateListing() {
  const listingFormStore = useListingFormStore();
  const { sendListingValidationMassage } = useTelegram();

  async function fetchInitialData() {
    const [listingProperties, managers] = await Promise.all([
      $fetch<InitialDataResponse>('/api/listing/admin/create-initial-data'),
      $fetch<ManagerOption[]>('/api/users/load-managers'),
    ]);

    listingFormStore.setInitialData(listingProperties, managers);
  }

  async function fetchListingUpdateData(listingId: number) {
    const listingData = await $fetch<ListingUpdateDataResponse>(
      `/api/listing/admin/update-data/${listingId}`,
    );

    listingFormStore.applyUpdateData(listingData);
  }

  async function initUpdateListingForm(listingId: number) {
    listingFormStore.resetState();
    await fetchInitialData();
    await fetchListingUpdateData(listingId);
  }

  async function updateListing(userRole: ListingUserRole, managerName?: string) {
    const listingId = listingFormStore.listingToUpdateId;
    const manualListingId = listingFormStore.manualListingId;

    if (listingId === null || manualListingId === null) {
      listingFormStore.setErrorMessages(['Не удалось определить редактируемый объект']);
      return null;
    }

    const { errors, payload } = buildListingPayload(
      listingFormStore.formData,
      ['ADMIN', 'MANAGER'].includes(userRole),
    );

    if (errors.length > 0 || !payload) {
      listingFormStore.setErrorMessages(errors);
      scrollToErrors();
      return null;
    }

    try {
      listingFormStore.isLoading = true;

      const listingResponse = await apiFetch<{ id: number }>('/api/listing/admin/update-listing', {
        method: 'PUT',
        body: {
          listing: payload,
          id: listingId,
          manualListingId,
        },
        alerts: true,
      });

      if (['TOURIST', 'LANDLORD', 'MANAGER'].includes(userRole)) {
        await sendListingValidationMassage(
          'update',
          listingResponse.id,
          userRole === 'MANAGER' ? managerName : undefined,
        );
      }

      await navigateTo({
        path: `/listing/${listingResponse.id}`,
      });

      return listingResponse;
    } catch (error) {
      console.error('Failed to update listing', error);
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
    fetchListingUpdateData,
    initUpdateListingForm,
    updateListing,
  };
}
