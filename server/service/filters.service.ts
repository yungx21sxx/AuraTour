import {prisma} from "#server/service/prisma.service";
import {PricePeriod, Prisma} from "@prisma/client";
import listingsService from "#server/service/listings.service";
import {FiltersDTO} from "~/modules/Search/types/dto.types";
import {CatalogCalculatedPrices, PriceUtils} from "#shared/utils/price.utils";
import {CacheUtils} from "#server/utils/cache.utils";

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
			AND: []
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
						amenityId: { in: filters.amenitiesId }
					}
				}
			});
		}

		// Аналогично для других M2M отношений
		if (!exclude.includes('infrastructureId') && filters.infrastructureId.length > 0) {
			where.AND.push({
				infrastructure: {
					every: {
						infrastructureId: { in: filters.infrastructureId }
					}
				}
			});
		}

		if (!exclude.includes('foodsId') && filters.foodsId.length > 0) {
			where.AND.push({
				food: {
					every: {
						foodId: { in: filters.foodsId }
					}
				}
			});
		}

		// Для типов жилья
		if (!exclude.includes('housingTypesId') && filters.housingTypesId.length > 0) {
			where.AND.push({
				typeId: { in: filters.housingTypesId }
			});
		}

		return where;
	}


	async refreshHousingTypes(cityId: number | null, filters: FiltersDTO) {
		const allTypes = await prisma.listingType.findMany();
		const counts = [];

		for (const type of allTypes) {
			const filterQuery = this.buildFilterQuery(
				{ ...filters, housingTypesId: filters.housingTypesId.filter(id => id !== type.id) },
				['housingTypesId']
			);

			const count = await prisma.listing.count({
				where: {
					...filterQuery,
					cityId: cityId || undefined,
					typeId: type.id
				}
			});

			counts.push({
				...type,
				count
			});
		}

		return counts;
	}

	async refreshListingsPerAmenityByCity(cityId: number | null, filters: FiltersDTO) {
		const amenities = await prisma.amenity.findMany();
		const counts = [];

		for (const amenity of amenities) {
			const filterQuery = this.buildFilterQuery(
				{ ...filters, amenitiesId: filters.amenitiesId.filter(id => id !== amenity.id) },
				['amenitiesId']
			);

			const count = await prisma.listing.count({
				where: {
					...filterQuery,
					cityId: cityId || undefined,
					amenities: {
						some: {
							amenityId: amenity.id
						}
					}
				}
			});

			counts.push({
				...amenity,
				count
			});
		}

		return counts;
	}

	async refreshListingsPerFoodTypeByCity(cityId: number | null, filters: FiltersDTO) {
		const foods = await prisma.food.findMany();
		const counts = [];

		for (const food of foods) {
			const filterQuery = this.buildFilterQuery(
				{ ...filters, foodsId: filters.foodsId.filter(id => id !== food.id) },
				['foodsId']
			);

			const count = await prisma.listing.count({
				where: {
					...filterQuery,
					cityId: cityId || undefined,
					food: {
						some: {
							foodId: food.id
						}
					}
				}
			});

			counts.push({
				...food,
				count
			});
		}

		return counts;
	}

	async refreshListingsPerInfrastructureByCity(cityId: number | null, filters: FiltersDTO) {
		const infrastructures = await prisma.infrastructure.findMany();
		const counts = [];

		for (const infra of infrastructures) {
			const filterQuery = this.buildFilterQuery(
				{ ...filters, infrastructureId: filters.infrastructureId.filter(id => id !== infra.id) },
				['infrastructureId']
			);

			const count = await prisma.listing.count({
				where: {
					...filterQuery,
					cityId: cityId || undefined,
					infrastructure: {
						some: {
							infrastructureId: infra.id
						}
					}
				}
			});

			counts.push({
				...infra,
				count
			});
		}

		return counts;
	}

	async refreshMinAndMaxPriceForCity(cityId: number | null, startDate: Date | null, endDate: Date | null, filters: FiltersDTO) {
		const where = {
			...(cityId ? { cityId } : {}),
			...this.buildFilterQuery(filters),
			validated: true
		};

		const listings = await prisma.listing.findMany({
			where,
			include: {
				manualListingData: {
					include: {
						pricePeriods: true,
						rooms: {
							include: {
								pricePeriods: true
							}
						}
					}
				},
				aleanListingData: {
					include: {
						RoomCategoryList: {
							include: {
								pricePeriods: true
							}
						}
					}
				}
			}
		});

		let minPrice: number | null = null;
		let maxPrice: number | null = null;
		const priceUtils = new PriceUtils();

		listings.forEach(listing => {
			let calculatedPrices: CatalogCalculatedPrices | null = null;
			let listingMinPrice: number = listing.minPrice;

			// Обработка Alean данных
			if (listing.aleanListingData) {
				// Если есть категории комнат, берем первую
				if (listing.aleanListingData.RoomCategoryList && listing.aleanListingData.RoomCategoryList.length > 0) {
					const roomCategory = listing.aleanListingData.RoomCategoryList[0];
					const pricePeriods = roomCategory.pricePeriods || [];
					calculatedPrices = priceUtils.calculateAleanPrices(pricePeriods, listingMinPrice, startDate, endDate);
				}
			}
			// Обработка Manual данных
			else if (listing.manualListingData) {
				let pricePeriods;
				
				if (listing.manualListingData.rooms && listing.manualListingData.rooms.length > 0) {
					// Берём первую комнату
					pricePeriods = listing.manualListingData.rooms[0].pricePeriods || [];
					listingMinPrice = listing.manualListingData.minPrice || listing.minPrice;
				} else {
					pricePeriods = listing.manualListingData.pricePeriods || [];
					listingMinPrice = listing.minPrice;
				}
				
				calculatedPrices = priceUtils.calculateManualPrices(pricePeriods, listingMinPrice, startDate, endDate);
			}

			// Обновляем минимальную и максимальную цены
			if (calculatedPrices) {
				if (minPrice === null || calculatedPrices.dailyPrice < minPrice) {
					minPrice = calculatedPrices.dailyPrice;
				}
				if (maxPrice === null || calculatedPrices.dailyPrice > maxPrice) {
					maxPrice = calculatedPrices.dailyPrice;
				}
			} else if (listingMinPrice) {
				if (minPrice === null || listingMinPrice < minPrice) {
					minPrice = listingMinPrice;
				}
				if (maxPrice === null || listingMinPrice > maxPrice) {
					maxPrice = listingMinPrice;
				}
			}
		});

		return { minPrice, maxPrice };
	}

	async loadHousingTypes(cityId: number | null) {
		try {
			// Сначала получим ID города по его названию
			const allTypes = await prisma.listingType.findMany({
				select: {
					id: true,
					name: true,
					value: true, // Предполагаем, что это поле тоже нужно включить
				}
			});
			// Для каждого типа жилья подсчитываем количество объектов в указанном городе
			const countsByType = await Promise.all(allTypes.map(async (type) => {
				const query = cityId ? {
					typeId: type.id,
					cityId: cityId,
				} : {typeId: type.id}

				const count = await prisma.listing.count({
					where: {
						...query,
						validated: true
					},
				});
				return {
					id: type.id,
					name: type.name,
					value: type.value,
					count: count,
				};
			}));

			return countsByType;
		} catch (error) {
			console.error('Произошла ошибка при подсчёте объектов:', error);
		}

	}
	toUTCStartOfDay(dateString: Date) {
		const date = new Date(dateString);
		return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
	}
	async getMinAndMaxPriceForCity(cityId: number | null, startDate: Date | null, endDate: Date | null) {
		try {

			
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
			const listings = allListings.filter(listing => {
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

					// Обработка Alean данных
					if (listing.aleanListingData) {
						// Если есть категории комнат, берем первую
						if (listing.aleanListingData.RoomCategoryList && listing.aleanListingData.RoomCategoryList.length > 0) {
							const roomCategory = listing.aleanListingData.RoomCategoryList[0];
							const pricePeriods = roomCategory.pricePeriods || [];
							calculatedPrices = priceUtils.calculateAleanPrices(pricePeriods, listingMinPrice, effectiveStartDate, effectiveEndDate);

						}
					}
					// Обработка Manual данных
					else if (listing.manualListingData) {
						let pricePeriods;
						
						if (listing.manualListingData.rooms && listing.manualListingData.rooms.length > 0) {
							// Берём первую комнату
							pricePeriods = listing.manualListingData.rooms[0].pricePeriods || [];
							listingMinPrice = listing.manualListingData?.minPrice || listing.minPrice;
						} else {
							pricePeriods = listing.manualListingData.pricePeriods || [];
							listingMinPrice = listing.minPrice;
						}
						
						calculatedPrices = priceUtils.calculateManualPrices(pricePeriods, listingMinPrice, effectiveStartDate, effectiveEndDate);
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
						if (calculatedPrices.dailyPrice !== null && !isNaN(calculatedPrices.dailyPrice) && calculatedPrices.dailyPrice > 0) {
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
				}
			});


			// Если не удалось найти ни одной корректной цены, устанавливаем значения по умолчанию
			if (validPricesCount === 0 || minPrice === null || maxPrice === null || minPrice <= 0 || maxPrice <= 0) {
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
					listing: cityId ? {
						cityId: cityId,
					} : {},
				},

			});

			counts.push({
				id: amenity.id,
				name: amenity.name,
				value: amenity.value,
				count: count,
			});
		}

		return counts;
	}

	async countListingsPerInfrastructureByCity(cityId: number | null) {
		const infrastructures = await prisma.infrastructure.findMany();
		const counts = [];

		for (const infrastructure of infrastructures) {
			// Для каждого удобства подсчитываем количество связанных объектов аренды в указанном городе
			const count = await prisma.listingInfrastructure.count({
				where: {
					infrastructureId: infrastructure.id,
					listing: cityId ? {
						cityId: cityId,
					} : {},
				},
			});

			counts.push({
				id: infrastructure.id,
				name: infrastructure.name,
				value: infrastructure.value,
				count: count,
			});
		}

		return counts;
	}
	async countListingsPerFoodTypeByCity(cityId: number | null) {
		const foods = await prisma.food.findMany();
		const counts = [];

		for (const food of foods) {
			// Для каждого удобства подсчитываем количество связанных объектов аренды в указанном городе
			const count = await prisma.listingFood.count({
				where: {
					foodId: food.id,
					listing: cityId ? {
						cityId: cityId,
					} : {},
				},
			});

			counts.push({
				id: food.id,
				name: food.name,
				value: food.value,
				count: count,
			});
		}

		return counts;
	}
}

export default new FiltersService()