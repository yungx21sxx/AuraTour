export const listingSearchSortFields = [
  { id: 'createdAt', label: 'Дата создания' },
  { id: 'bookings', label: 'Брони' },
  { id: 'title', label: 'Название' },
  { id: 'city', label: 'Город' },
  { id: 'address', label: 'Адрес' },
  { id: 'sourceType', label: 'Тип объекта' },
  { id: 'housingType', label: 'Тип жилья' },
  { id: 'minPrice', label: 'Мин. цена' },
  { id: 'manager', label: 'Менеджер' },
  { id: 'owner', label: 'Владелец' },
  { id: 'catalogPosition', label: 'Позиция в каталоге' },
  { id: 'cityPosition', label: 'Позиция в городе' }
] as const

export type ListingSearchSortId = (typeof listingSearchSortFields)[number]['id']
export type ListingSearchSortOrder = 'asc' | 'desc'

export function listingSearchSortValue(sortBy: string, sortOrder: ListingSearchSortOrder) {
  return `${sortBy}:${sortOrder}`
}

export function listingSearchSortItems() {
  return listingSearchSortFields.flatMap(field => [
    {
      label: `${field.label}, по возрастанию`,
      value: listingSearchSortValue(field.id, 'asc')
    },
    {
      label: `${field.label}, по убыванию`,
      value: listingSearchSortValue(field.id, 'desc')
    }
  ])
}
