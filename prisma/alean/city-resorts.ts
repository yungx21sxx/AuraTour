/** Id курортов Алеан по slug города каталога. В GetTours уходит `resorts`, не сотни hotelCID. Цандрипш у Алеан подписан как Гагра, в каталоге это отдельный город. */
export const citiesSlugsCompareWithAleanResortIDs: Record<string, number[]> = {
  'gagra': [102, 1134, 1704],
  'picunda': [1482, 106, 109, 1710, 1343],
  'candripsh': [1707],
  'gudauta': [116, 1053, 1170, 1224],
  'novyy-afon': [123],
  'ochamchyra': [603],
  'suhum': [1040, 111, 1337, 1640]
}
