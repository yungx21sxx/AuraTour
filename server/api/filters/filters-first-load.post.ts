import filtersService from '#server/service/filters.service';
import type { FetchCatalogBookingInfoDTO } from '#shared/types/dto/catalog.dto';
export default defineEventHandler(async (event) => {
  const dto = await readBody<FetchCatalogBookingInfoDTO>(event);
  try {
    const [housingTypes, { minPrice, maxPrice }, amenities, foods, infrastructure] =
      await Promise.all([
        filtersService.loadHousingTypes(dto.cityId),
        filtersService.getMinAndMaxPriceForCity(dto.cityId, dto.checkIn, dto.checkOut),
        filtersService.countListingsPerAmenityByCity(dto.cityId),
        filtersService.countListingsPerFoodTypeByCity(dto.cityId),
        filtersService.countListingsPerInfrastructureByCity(dto.cityId),
      ]);
    return {
      priceFrom: minPrice,
      priceTo: maxPrice,
      housingTypes,
      amenities,
      foods,
      infrastructure,
    };
  } catch (e) {
    console.log(e);
  }
});
