import type { FiltersDTO } from '#shared/types/dto/filters.dto'
import type { IListingMapResponse } from '#shared/types/response/listing.response'
import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types'
import { searchFilteredListings } from '#server/modules/listing'

export default defineEventHandler(async (event) => {
  const { filters, booking } = await readBody<{
    filters: FiltersDTO
    booking: BookingInfoDTO
  }>(event)
  return searchFilteredListings<IListingMapResponse>(
    booking,
    filters,
    'popularity',
    'map',
    1,
    null
  )
})
