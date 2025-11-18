import filtersService from '#server/service/filters.service';
import type { BookingInfoDTO } from '~/types/dto.types';
import fs from 'fs';
export default defineEventHandler(async (event) => {
  const dto = await readBody<BookingInfoDTO>(event);
  try {
    const [housingTypes, { minPrice, maxPrice }, amenities, foods, infrastructure] =
      await Promise.all([
        filtersService.loadHousingTypes(dto.cityId),
        filtersService.getMinAndMaxPriceForCity(dto.cityId, dto.checkIn, dto.checkOut),
        filtersService.countListingsPerAmenityByCity(dto.cityId),
        filtersService.countListingsPerFoodTypeByCity(dto.cityId),
        filtersService.countListingsPerInfrastructureByCity(dto.cityId),
      ]);
    fs.writeFileSync(
      'filters.json',
      JSON.stringify(
        {
          priceFrom: minPrice,
          priceTo: maxPrice,
          housingTypes,
          amenities,
          foods,
          infrastructure,
        },
        null,
        2,
      ),
      'utf-8',
    );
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
