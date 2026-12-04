import type { BookingAdminListItemResponse } from '#shared/types/response/booking.response'
import type { BookingListFilters } from '~/modules/Admin/Booking/model/bookingList.types'
import {
  getAleanPaymentStatusText,
  getStatusColor,
  getStatusText
} from '~/modules/Admin/Booking/utils'

const moneyFormatter = new Intl.NumberFormat('ru-RU')
const countFormatter = new Intl.NumberFormat('ru-RU')

export function formatBookingMoney(value?: number | null) {
  return `${moneyFormatter.format(value || 0)} ₽`
}

export function formatBookingCount(value: number) {
  return countFormatter.format(value)
}

export function formatDateInput(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function checkInRange(startOffset: number, endOffset: number) {
  const start = new Date()
  const end = new Date()
  start.setDate(start.getDate() + startOffset)
  end.setDate(end.getDate() + endOffset)
  return {
    from: formatDateInput(start),
    to: formatDateInput(end)
  }
}

export function bookingFilterKey(filters: BookingListFilters) {
  return [
    filters.cityId ?? 'ALL',
    filters.managerId ?? 'ALL',
    filters.statuses.length
      ? [...filters.statuses].sort().join(',')
      : 'ALL',
    filters.sortBy,
    filters.sortOrder,
    filters.guestQuery || 'ALL',
    filters.listingId ?? 'ALL',
    filters.sourceType ?? 'ALL',
    filters.housingTypeId ?? 'ALL',
    filters.checkInFrom || 'ALL',
    filters.checkInTo || 'ALL'
  ] as const
}

export function buildBookingListParams(
  filters: BookingListFilters,
  page: number,
  pageSize: number
) {
  return {
    page,
    pageSize,
    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    ...(filters.cityId !== null
      ? { cityId: filters.cityId }
      : {}),
    ...(filters.managerId !== null
      ? { managerId: filters.managerId }
      : {}),
    ...(filters.statuses.length
      ? {
          status: filters.statuses.join(',')
        }
      : {}),
    ...(filters.guestQuery
      ? { q: filters.guestQuery }
      : {}),
    ...(filters.listingId !== null
      ? { listingId: filters.listingId }
      : {}),
    ...(filters.sourceType
      ? { sourceType: filters.sourceType }
      : {}),
    ...(filters.housingTypeId !== null
      ? { housingTypeId: filters.housingTypeId }
      : {}),
    ...(filters.checkInFrom
      ? { checkInFrom: filters.checkInFrom }
      : {}),
    ...(filters.checkInTo
      ? { checkInTo: filters.checkInTo }
      : {})
  }
}

export function bookingGuestName(booking: BookingAdminListItemResponse) {
  return booking.user
    ? [booking.user.name, booking.user.surname, booking.user.patronymic].filter(Boolean).join(' ')
    : [booking.userName, booking.userSurname, booking.userPatronymic].filter(Boolean).join(' ')
}

export function bookingManagerName(booking: BookingAdminListItemResponse) {
  if (!booking.managedBy)
    return 'Не назначен'
  return [booking.managedBy.name, booking.managedBy.surname].filter(Boolean).join(' ')
}

export function bookingChargedTotal(booking: BookingAdminListItemResponse) {
  return booking.bonusApplied ? booking.totalPriceWithBonus : booking.totalPrice
}

export function bookingChargedPrepay(booking: BookingAdminListItemResponse) {
  return booking.bonusApplied ? booking.prepayWithBonus : booking.prepay
}

export function bookingListStatusText(booking: BookingAdminListItemResponse) {
  if (booking.isLandlordCreated)
    return 'Закрыто владельцем'
  if (booking.aleanPaymentInfo) {
    return getAleanPaymentStatusText(booking.aleanPaymentInfo.paymentStatus)
  }
  return getStatusText(booking.status)
}

export function bookingListStatusColor(booking: BookingAdminListItemResponse) {
  if (booking.isLandlordCreated)
    return 'green'
  if (booking.aleanPaymentInfo)
    return 'secondary'
  return getStatusColor(booking.status)
}
