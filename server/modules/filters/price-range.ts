import { CacheUtils } from '#server/utils/cache.utils';
import type { CatalogCalculatedPrices } from '#shared/utils/price.utils';
import { PriceUtils } from '#shared/utils/price.utils';

export async function getMinAndMaxPriceForCity(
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
            listingMinPrice = listing.minPrice;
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
