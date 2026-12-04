<script setup lang="ts">
import type { AleanHotelDescription } from '#shared/types/response/alean.response'
import type { ManualListingDataResponse } from '#shared/types/response/listing.response'
import { SCOPES } from '#shared/auth/scopes'
import { apiFetch } from '~/common/api/client'
import useListing from '~/modules/Listing/entities/listing/model/useListing'
import ListingManageScreen from '~/modules/Listing/widgets/listing-admin/ui/ListingManageScreen.vue'

definePageMeta({
  layout: 'admin',
  requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER]
})

const route = useRoute()
const listingId = computed(() => Number(route.params.id))
const { initListingData } = useListing()

const { data, error } = await useAsyncData(
  () => `admin-listing-${listingId.value}`,
  async () => {
    const source = await apiFetch<{
      sourceType: 'ALEAN' | 'MANUAL'
      CID: string | null
    }>(`/api/listing/${listingId.value}/source`)

    if (source.sourceType === 'ALEAN') {
      if (!source.CID) {
        throw createError({
          statusCode: 404,
          statusMessage: 'У объекта Алеан нет CID'
        })
      }

      const hotel = await apiFetch<AleanHotelDescription>(`/api/alean/hotel/${source.CID}`)
      return { source: 'ALEAN' as const, listing: hotel }
    }

    const listing = await apiFetch<ManualListingDataResponse>(`/api/listing/${listingId.value}`)
    return { source: 'MANUAL' as const, listing }
  }
)

if (data.value) {
  initListingData(data.value.listing, data.value.source)
}
</script>

<template>
  <ListingManageScreen v-if="data" />
  <UAlert
    v-else
    color="error"
    variant="subtle"
    title="Объект не найден"
    :description="error?.message"
  />
</template>
