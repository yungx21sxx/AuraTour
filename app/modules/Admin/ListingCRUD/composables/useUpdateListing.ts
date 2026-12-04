import type {
  InitialDataResponse,
  ListingUpdateDataResponse,
  ManagerOption
} from '#shared/types/response/listing-update-data.response'

import type { ListingUserRole } from '~/modules/Admin/ListingCRUD/utils/listingForm'
import { storeToRefs } from 'pinia'
import { apiFetch } from '~/common/api/client'
import { useTelegram } from '~/common/lib/useTelegram'
import { useListingFormStore } from '~/modules/Admin/ListingCRUD/stores/useListingFormStore'
import {
  buildListingPayload

} from '~/modules/Admin/ListingCRUD/utils/listingForm'

export default function useUpdateListing() {
  const listingFormStore = useListingFormStore()
  const { sendListingValidationMassage } = useTelegram()

  async function fetchInitialData() {
    const [listingProperties, managers] = await Promise.all([
      apiFetch<InitialDataResponse>('/api/listing/admin/create-initial-data'),
      apiFetch<ManagerOption[]>('/api/users/load-managers')
    ])

    listingFormStore.setInitialData(listingProperties, managers)
  }

  async function fetchListingUpdateData(listingId: number) {
    const listingData = await apiFetch<ListingUpdateDataResponse>(
      `/api/listing/admin/update-data/${listingId}`
    )

    listingFormStore.applyUpdateData(listingData)
  }

  async function initUpdateListingForm(listingId: number) {
    listingFormStore.resetState()
    await fetchInitialData()
    await fetchListingUpdateData(listingId)
  }

  async function updateListing(userRole: ListingUserRole, managerName?: string) {
    const listingId = listingFormStore.listingToUpdateId
    const manualListingId = listingFormStore.manualListingId

    if (listingId === null || manualListingId === null) {
      listingFormStore.setErrorMessages(['Не удалось определить редактируемый объект'])
      return null
    }

    const { errors, payload } = buildListingPayload(
      listingFormStore.formData,
      ['ADMIN', 'MANAGER'].includes(userRole)
    )

    if (errors.length > 0 || !payload) {
      listingFormStore.setErrorMessages(errors)
      return null
    }

    try {
      listingFormStore.isLoading = true

      const listingResponse = await apiFetch<{ id: number }>('/api/listing/admin/update-listing', {
        method: 'PUT',
        body: {
          listing: payload,
          id: listingId,
          manualListingId
        },
        alerts: true
      })

      if (['TOURIST', 'LANDLORD', 'MANAGER'].includes(userRole)) {
        await sendListingValidationMassage(
          'update',
          listingResponse.id,
          userRole === 'MANAGER'
            ? managerName
            : undefined
        )
      }

      await navigateTo({
        path: `/listing/${listingResponse.id}`
      })

      return listingResponse
    } catch (error) {
      console.error('Failed to update listing', error)
      listingFormStore.setErrorMessages(['Что-то пошло не так'])
      return null
    } finally {
      listingFormStore.isLoading = false
    }
  }

  return {
    ...storeToRefs(listingFormStore),
    fetchInitialData,
    fetchListingUpdateData,
    initUpdateListingForm,
    updateListing
  }
}
