import type { AleanHotelListItem, AleanRestService } from '../rest';

export async function loadAbkhaziaHotels(restService: AleanRestService) {
  const [resorts, hotels] = await Promise.all([
    restService.getResorts(),
    restService.getHotels(),
  ]);

  const abkhaziaResortIds = new Set(
    resorts.data.filter((resort) => resort.countryId === 5).map((resort) => resort.id),
  );
  const uniqueHotels = new Map<number, AleanHotelListItem>();

  for (const hotel of hotels.data) {
    if (abkhaziaResortIds.has(hotel.resortId)) {
      uniqueHotels.set(hotel.id, hotel);
    }
  }

  return [...uniqueHotels.values()];
}
