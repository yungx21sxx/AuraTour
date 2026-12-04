import type {
  BookingListTableHeader,
  BookingSortOption,
  BookingSourceOption,
  BookingStatusChoice
} from '~/modules/Admin/Booking/model/bookingList.types'

export const BOOKING_CARD_PAGE_SIZE = 10

export const statusOptions: BookingStatusChoice[] = [
  { value: 'PENDING', label: 'Ожидает подтверждения' },
  { value: 'CONFIRMED', label: 'Подтверждено' },
  { value: 'CANCELLED', label: 'Отменено' },
  { value: 'COMPLETED', label: 'Завершено' }
]

export const sourceOptions: BookingSourceOption[] = [
  { value: 'MANUAL', label: 'Наш объект' },
  { value: 'ALEAN', label: 'Алеан' }
]

export const sortOptions: BookingSortOption[] = [
  {
    value: 'createdAt:desc',
    label: 'Сначала новые заявки',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  },
  {
    value: 'createdAt:asc',
    label: 'Сначала старые заявки',
    sortBy: 'createdAt',
    sortOrder: 'asc'
  },
  {
    value: 'checkIn:desc',
    label: 'Заезд: сначала поздние',
    sortBy: 'checkIn',
    sortOrder: 'desc'
  },
  {
    value: 'checkIn:asc',
    label: 'Заезд: сначала ранние',
    sortBy: 'checkIn',
    sortOrder: 'asc'
  },
  {
    value: 'checkOut:desc',
    label: 'Выезд: сначала поздние',
    sortBy: 'checkOut',
    sortOrder: 'desc'
  },
  {
    value: 'checkOut:asc',
    label: 'Выезд: сначала ранние',
    sortBy: 'checkOut',
    sortOrder: 'asc'
  },
  {
    value: 'totalPrice:desc',
    label: 'Сначала дороже',
    sortBy: 'totalPrice',
    sortOrder: 'desc'
  },
  {
    value: 'totalPrice:asc',
    label: 'Сначала дешевле',
    sortBy: 'totalPrice',
    sortOrder: 'asc'
  }
]

export const bookingListTableHeaders: BookingListTableHeader[] = [
  {
    title: '№',
    key: 'id',
    sortable: false,
    minWidth: 70
  },
  {
    title: 'Создана',
    key: 'createdAt',
    sortable: true,
    minWidth: 120
  },
  {
    title: 'Объект',
    key: 'listing',
    sortable: false,
    minWidth: 200
  },
  {
    title: 'Заезд',
    key: 'checkIn',
    sortable: true,
    minWidth: 120
  },
  {
    title: 'Выезд',
    key: 'checkOut',
    sortable: true,
    minWidth: 120
  },
  {
    title: 'Гость',
    key: 'guest',
    sortable: false,
    minWidth: 180
  },
  {
    title: 'Статус',
    key: 'status',
    sortable: false,
    minWidth: 160
  },
  {
    title: 'Итог',
    key: 'total',
    sortable: false,
    minWidth: 120,
    align: 'end'
  },
  {
    title: 'Предоплата',
    key: 'prepay',
    sortable: false,
    minWidth: 120,
    align: 'end'
  },
  {
    title: 'Менеджер',
    key: 'manager',
    sortable: false,
    minWidth: 140
  }
]
