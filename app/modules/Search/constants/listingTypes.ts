export interface ListingTypeOption {
  id: 'ALEAN' | 'MANUAL';
  value: 'ALEAN' | 'MANUAL';
  name: string;
  count: number;
}

export const LISTING_TYPE_OPTIONS: ListingTypeOption[] = [
  {
    id: 'ALEAN',
    value: 'ALEAN',
    name: 'Алеан',
    count: 1,
  },
  {
    id: 'MANUAL',
    value: 'MANUAL',
    name: 'Наши',
    count: 1,
  },
];

export const DISABLED_ROOM_FILTER_TYPES = [2, 6, 8];

export const isRoomFilterDisabled = (selectedTypes: number[]): boolean => {
  return selectedTypes.some((id) => DISABLED_ROOM_FILTER_TYPES.includes(id));
};

export const SEO_LISTING_TYPES = [
  { slug: 'flat', name: 'Квартиры, апартаменты' },
  { slug: 'guest-house', name: 'Гостевые дома' },
  { slug: 'cottages', name: 'Коттеджи' },
  { slug: 'house', name: 'Дома под ключ' },
  { slug: 'villa', name: 'Виллы' },
  { slug: 'hotels', name: 'Гостиницы и отели' },
] as const;
