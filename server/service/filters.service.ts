import { prisma } from '#server/service/prisma.service';
import type { Prisma } from '@prisma/client';
import { PricePeriod } from '@prisma/client';
import listingsService from '#server/service/listings.service';
import type { FiltersDTO } from '~/modules/Search/types/dto.types';
import type { CatalogCalculatedPrices } from '#shared/utils/price.utils';
import { PriceUtils } from '#shared/utils/price.utils';
import { CacheUtils } from '#server/utils/cache.utils';

// interface BookingInfoDTO {
// 	citySlug: string | null;
// 	checkIn: Date,
// 	checkOut: Date,
// 	peoples: number
// }

// interface FiltersDTO {
// 	priceFrom: number,
// 	priceTo: number,
// 	amenitiesId: number[],
// 	foodsId: number[],
// 	housingTypesId: number[],
// 	minRoomCount: number;
// 	infrastructureId: number[]
// }
//
class FiltersService {
  private buildFilterQuery(filters: FiltersDTO, exclude: string[] = []) {
    const where: Prisma.ListingWhereInput = {
      AND: [],
    };

    // Базовые условия
    where.validated = true;

    // Фильтр по цене
    if (!exclude.includes('price')) {
      const priceConditions = [];
      if (filters.priceFrom) priceConditions.push({ minPrice: { gte: filters.priceFrom } });
      if (filters.priceTo) priceConditions.push({ minPrice: { lte: filters.priceTo } });
      if (priceConditions.length > 0) where.AND.push({ AND: priceConditions });
    }

    // Фильтр по удобствам (требуем ВСЕ выбранные аментисы)
    if (!exclude.includes('amenitiesId') && filters.amenitiesId.length > 0) {
      where.AND.push({
        amenities: {
          every: {
            amenityId: { in: filters.amenitiesId },
          },
        },
      });
    }

    // Аналогично для других M2M отношений
    if (!exclude.includes('infrastructureId') && filters.infrastructureId.length > 0) {
      where.AND.push({
        infrastructure: {
          every: {
            infrastructureId: { in: filters.infrastructureId },
          },
        },
      });
    }

    if (!exclude.includes('foodsId') && filters.foodsId.length > 0) {
      where.AND.push({
        food: {
          every: {
            foodId: { in: filters.foodsId },
          },
        },
      });
    }

    // Для типов жилья
    if (!exclude.includes('housingTypesId') && filters.housingTypesId.length > 0) {
      where.AND.push({
        typeId: { in: filters.housingTypesId },
      });
    }

    return where;
  }

  async loadHousingTypes(cityId: number | null) {
    try {
      // Сначала получим ID города по его названию
      const allTypes = await prisma.listingType.findMany({
        select: {
          id: true,
          name: true,
          value: true, // Предполагаем, что это поле тоже нужно включить
        },
      });
      // Для каждого типа жилья подсчитываем количество объектов в указанном городе
      const countsByType = await Promise.all(
        allTypes.map(async (type) => {
          const query = cityId
            ? {
                typeId: type.id,
                cityId: cityId,
              }
            : { typeId: type.id };

          const count = await prisma.listing.count({
            where: {
              ...query,
              validated: true,
            },
          });
          return {
            id: type.id,
            name: type.name,
            value: type.value,
            count: count,
          };
        }),
      );

      return countsByType.sort((a, b) => b.count - a.count);
    } catch (error) {
      console.error('Произошла ошибка при подсчёте объектов:', error);
    }
  }
  toUTCStartOfDay(dateString: Date) {
    const date = new Date(dateString);
    return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  }
  async getMinAndMaxPriceForCity(
    cityId: number | null,
    startDate: Date | null,
    endDate: Date | null,
  ) {
    try {
      // Проверяем наличие дат
      const hasDates = startDate && endDate;

      // Если даты не указаны, используем текущую дату и дату через 1 день
      const effectiveStartDate = startDate || new Date();
      const effectiveEndDate = endDate || new Date(new Date().setDate(new Date().getDate() + 1));

      // Проверяем доступность CacheUtils
      if (!CacheUtils || typeof CacheUtils.getCachedCatalog !== 'function') {
        console.error('CacheUtils не определен или метод getCachedCatalog недоступен');
        return { minPrice: 1000, maxPrice: 50000 }; // Значения по умолчанию
      }

      const allListings = await CacheUtils.getCachedCatalog(); // Получаем весь каталог из кеша

      if (!allListings || !Array.isArray(allListings) || allListings.length === 0) {
        console.log('Кеш каталога пуст или некорректен, возвращаем значения по умолчанию');
        return { minPrice: 1000, maxPrice: 50000 }; // Значения по умолчанию
      }

      // Фильтруем только валидированные и при необходимости — по городу
      const listings = allListings.filter((listing) => {
        if (!listing || !listing.validated) return false;
        if (cityId !== null && listing.cityId !== cityId) return false;
        return true;
      });

      // Проверяем, есть ли объекты после фильтрации
      if (listings.length === 0) {
        return { minPrice: 1000, maxPrice: 50000 }; // Значения по умолчанию
      }

      let minPrice: number | null = null;
      let maxPrice: number | null = null;
      const priceUtils = new PriceUtils();
      let validPricesCount = 0;

      listings.forEach((listing, index) => {
        try {
          let calculatedPrices: CatalogCalculatedPrices | null = null;
          let listingMinPrice: number | null = listing.minPrice || null;

          // Проверяем, что minPrice существует и является числом
          if (listingMinPrice === null || isNaN(listingMinPrice) || listingMinPrice <= 0) {
            return; // Пропускаем этот объект
          }

          // Если даты не указаны, используем только minPrice из таблицы Listing
          if (!hasDates) {
            // Обновляем минимальную и максимальную цены на основе minPrice
            if (minPrice === null || listingMinPrice < minPrice) {
              minPrice = listingMinPrice;
            }
            if (maxPrice === null || listingMinPrice > maxPrice) {
              maxPrice = listingMinPrice;
            }
            validPricesCount++;
            return; // Переходим к следующему объекту
          }

          // Обработка Alean данных
          if (listing.aleanListingData) {
            // Находим категорию с минимальной ценой
            let minPriceCategory = null;
            let minCategoryPrice = Infinity;

            if (
              listing.aleanListingData.RoomCategoryList &&
              listing.aleanListingData.RoomCategoryList.length > 0
            ) {
              for (const category of listing.aleanListingData.RoomCategoryList) {
                if (category.minPrice !== null && category.minPrice < minCategoryPrice) {
                  minCategoryPrice = category.minPrice;
                  minPriceCategory = category;
                }
              }
            }

            // Если не нашли категорию с минимальной ценой, берем первую с ценой или периодами
            const firstCategory =
              minPriceCategory ||
              listing.aleanListingData.RoomCategoryList?.filter(
                (i) => i.minPrice || i.pricePeriods.length > 0,
              )[0];

            const pricePeriods = firstCategory?.pricePeriods ?? [];
            listingMinPrice = firstCategory?.minPrice ?? listing.minPrice;

            calculatedPrices = priceUtils.calculateAleanPrices(
              pricePeriods,
              listingMinPrice,
              effectiveStartDate,
              effectiveEndDate,
            );
          }
          // Обработка Manual данных
          else if (listing.manualListingData) {
            let pricePeriods;

            if (listing.manualListingData.rooms && listing.manualListingData.rooms.length > 0) {
              // Находим номер с минимальной ценой
              let minPriceRoom = null;
              let minRoomPrice = Infinity;

              for (const room of listing.manualListingData.rooms) {
                if (room.minPrice !== null && room.minPrice < minRoomPrice) {
                  minRoomPrice = room.minPrice;
                  minPriceRoom = room;
                }
              }

              // Используем периоды цен из номера с минимальной ценой
              pricePeriods = minPriceRoom?.pricePeriods ?? [];
              listingMinPrice = minPriceRoom?.minPrice ?? listing.minPrice;
            } else {
              // Если номеров нет (например, квартира), используем периоды цен из самого объекта
              pricePeriods = listing.manualListingData.pricePeriods ?? [];
              listingMinPrice = listing.manualListingData?.minPrice ?? listing.minPrice;
            }

            calculatedPrices = priceUtils.calculateManualPrices(
              pricePeriods,
              listingMinPrice,
              effectiveStartDate,
              effectiveEndDate,
            );
          }

          // Обновляем минимальную и максимальную цены
          if (!calculatedPrices) {
            if (listingMinPrice !== null && !isNaN(listingMinPrice) && listingMinPrice > 0) {
              if (minPrice === null || listingMinPrice < minPrice) {
                minPrice = listingMinPrice;
              }
              if (maxPrice === null || listingMinPrice > maxPrice) {
                maxPrice = listingMinPrice;
              }
              validPricesCount++;
            }
          } else {
            if (
              calculatedPrices.dailyPrice !== null &&
              !isNaN(calculatedPrices.dailyPrice) &&
              calculatedPrices.dailyPrice > 0
            ) {
              if (minPrice === null || calculatedPrices.dailyPrice < minPrice) {
                minPrice = calculatedPrices.dailyPrice;
              }
              if (maxPrice === null || calculatedPrices.dailyPrice > maxPrice) {
                maxPrice = calculatedPrices.dailyPrice;
              }
              validPricesCount++;
            }
          }
        } catch (listingError) {
          // Игнорируем ошибки для отдельных объектов
        }
      });

      // Если не удалось найти ни одной корректной цены, устанавливаем значения по умолчанию
      if (
        validPricesCount === 0 ||
        minPrice === null ||
        maxPrice === null ||
        minPrice <= 0 ||
        maxPrice <= 0
      ) {
        minPrice = 1000; // Минимальная цена по умолчанию
        maxPrice = 50000; // Максимальная цена по умолчанию
      }

      return { minPrice, maxPrice };
    } catch (error) {
      return { minPrice: 1000, maxPrice: 50000 }; // Значения по умолчанию в случае ошибки
    }
  }
  async countListingsPerAmenityByCity(cityId: number | null) {
    const amenities = await prisma.amenity.findMany();
    const counts = [];

    for (const amenity of amenities) {
      // Для каждого удобства подсчитываем количество связанных объектов аренды в указанном городе
      const count = await prisma.listingAmenity.count({
        where: {
          amenityId: amenity.id,
          listing: cityId
            ? {
                cityId: cityId,
              }
            : {},
        },
      });

      counts.push({
        id: amenity.id,
        name: amenity.name,
        value: amenity.value,
        count: count,
      });
    }

    return counts.sort((a, b) => b.count - a.count);
  }

  async countListingsPerInfrastructureByCity(cityId: number | null) {
    const infrastructures = await prisma.infrastructure.findMany();
    const counts = [];

    for (const infrastructure of infrastructures) {
      // Для каждого удобства подсчитываем количество связанных объектов аренды в указанном городе
      const count = await prisma.listingInfrastructure.count({
        where: {
          infrastructureId: infrastructure.id,
          listing: cityId
            ? {
                cityId: cityId,
              }
            : {},
        },
      });

      counts.push({
        id: infrastructure.id,
        name: infrastructure.name,
        value: infrastructure.value,
        count: count,
      });
    }

    return counts.sort((a, b) => b.count - a.count);
  }
  async countListingsPerFoodTypeByCity(cityId: number | null) {
    const foods = await prisma.food.findMany();
    const counts = [];

    for (const food of foods) {
      // Для каждого удобства подсчитываем количество связанных объектов аренды в указанном городе
      const count = await prisma.listingFood.count({
        where: {
          foodId: food.id,
          listing: cityId
            ? {
                cityId: cityId,
              }
            : {},
        },
      });

      counts.push({
        id: food.id,
        name: food.name,
        value: food.value,
        count: count,
      });
    }

    return counts.sort((a, b) => b.count - a.count);
  }
}

export default new FiltersService();
