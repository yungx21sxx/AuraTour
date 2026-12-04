export interface SortOption {
  text: string
  value: 'popularity' | 'sea-distance' | 'increase' | 'decrease' | 'last' | 'early'
}

export const BASE_SORT_OPTIONS: SortOption[] = [
  {
    text: 'По популярности',
    value: 'popularity'
  },
  {
    text: 'Близость к морю',
    value: 'sea-distance'
  },
  {
    text: 'По возрастанию цены',
    value: 'increase'
  },
  {
    text: 'По убыванию цены',
    value: 'decrease'
  }
]

export const ADMIN_SORT_OPTIONS: SortOption[] = [
  {
    text: 'Последние',
    value: 'last'
  },
  {
    text: 'Самые старые',
    value: 'early'
  }
]

export function getSortOptions(isAdmin: boolean): SortOption[] {
  return isAdmin
    ? [
        ...ADMIN_SORT_OPTIONS,
        ...BASE_SORT_OPTIONS
      ]
    : BASE_SORT_OPTIONS
}
