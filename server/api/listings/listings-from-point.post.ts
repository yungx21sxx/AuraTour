import type { BookingInfoDTO } from '~/modules/Booking/types/dto.types'
import { getListingsByIDs } from '#server/modules/listing'

export default defineEventHandler(async (event) => {
  const { IDs, booking } = await readBody<{
    IDs: number[]
    booking: BookingInfoDTO
  }>(event)
  return getListingsByIDs(IDs, booking)
})
