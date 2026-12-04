import type { FetchCatalogBookingInfoDTO } from '#shared/types/dto/catalog.dto'
import {
  countListingsPerAmenityByCity,
  countListingsPerFoodTypeByCity,
  countListingsPerInfrastructureByCity,
  getMinAndMaxPriceForCity,
  loadHousingTypes
} from '#server/modules/filters'

export default defineEventHandler(async (event) => {
  const dto = await readBody<FetchCatalogBookingInfoDTO>(event)
  try {
    const [housingTypes, { minPrice, maxPrice }, amenities, foods, infrastructure]
      = await Promise.all([
        loadHousingTypes(dto.cityId),
        getMinAndMaxPriceForCity(dto.cityId, dto.checkIn, dto.checkOut),
        countListingsPerAmenityByCity(dto.cityId),
        countListingsPerFoodTypeByCity(dto.cityId),
        countListingsPerInfrastructureByCity(dto.cityId)
      ])
    return {
      priceFrom: minPrice,
      priceTo: maxPrice,
      housingTypes,
      amenities,
      foods,
      infrastructure
    }
  } catch (e) {
    console.log(e)
  }
})
