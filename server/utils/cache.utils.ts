import {prisma} from "#server/service/prisma.service";
import {Prisma} from "@prisma/client";
import {FiltersDTO} from "~/types/dto.types";
import {BookingInfoDTO} from "~/modules/Booking/types/dto.types";
import {CatalogCalculatedPrices, PriceUtils} from "#shared/utils/price.utils";

const listingWithIncludes = Prisma.validator<Prisma.ListingDefaultArgs>()({
    include: {
        manualListingData: {
            include: {
                photos: true,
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
                HotelImageList: true,
                RoomCategoryList: {
                    include: {
                        pricePeriods: true
                    }
                },
                DistanceList: true
            }
        },
        amenities: { include: { amenity: true } },
        infrastructure: { include: { infrastructure: true } },
        food: { include: { food: true } },
        city: { include: { region: true } },
        reviews: { select: { rating: true } },
    },
});

export type ListingWithAllRelations = Prisma.ListingGetPayload<typeof listingWithIncludes>;


export class CacheUtils {
    static async updateCache() {
        const storage = useStorage('listings');
        const listings = await prisma.listing.findMany({
            include: {
                manualListingData: {
                    include: {
                        photos: true,
                        pricePeriods: true,
                        rooms: {
                            include: {
                                pricePeriods: true
                            }
                        },
                    },
                },
                aleanListingData: {
                    include: {
                        HotelImageList: true,
                        RoomCategoryList: {
                            include: {
                                pricePeriods: true
                            }
                        },
                        DistanceList: true
                    }
                },
                amenities: { include: { amenity: true } },
                infrastructure: { include: { infrastructure: true } },
                food: { include: { food: true } },
                city: { include: { region: true } },

                reviews: { select: { rating: true } },
            },
        });

        await storage.set<ListingWithAllRelations[]>('listings', listings);
    }
    static async getCachedCatalog(): Promise<ListingWithAllRelations[] | null> {
        return useStorage('listings').get<ListingWithAllRelations[]>('listings');
    }
    static async getCachedSearchData(): Promise<ListingWithAllRelations[] | null> {
        const listings = await this.getCachedCatalog();
        if (!listings) return null;
        return listings.filter(listing => [2, 3, 8].includes(listing.typeId))
    }
    static async searchFilteredListingsFromCache(
        bookingInfo: BookingInfoDTO,
        sortFilters: FiltersDTO,
        managerId: number | null
    ):  Promise<ListingWithAllRelations[]> {
        const listings = await this.getCachedCatalog(); // Загружаем кеш
        const priceUtils = new PriceUtils();

        if (!listings) return [];

        const filtered = listings.filter(listing => {
            // Город
            if (bookingInfo.citySlug && listing.city.slug !== bookingInfo.citySlug) return false;

            // Валидация
            if (!listing.validated) return false;

            // Фильтр по менеджеру
            if (managerId && listing.managerId !== managerId) return false;

            // Удобства
            if (sortFilters.amenitiesId.length > 0) {
                const amenityIds = listing.amenities.map(a => a.amenityId);
                if (!sortFilters.amenitiesId.every(id => amenityIds.includes(id))) return false;
            }

            // Питание
            if (sortFilters.foodsId.length > 0) {
                const foodIds = listing.food.map(f => f.foodId);
                if (!sortFilters.foodsId.every(id => foodIds.includes(id))) return false;
            }

            // Тип жилья
            if (sortFilters.housingTypesId.length > 0 && !sortFilters.housingTypesId.includes(listing.typeId)) {
                return false;
            }

            // Инфраструктура
            if (sortFilters.infrastructureId.length > 0) {
                const infraIds = (listing.infrastructure ?? []).map(i => i.infrastructureId);
                if (!sortFilters.infrastructureId.every(id => infraIds.includes(id))) return false;
            }

            // Кол-во комнат (если тип не общий номер, не кровать, не диван и т.п.)
            const skipRoomCount = sortFilters.housingTypesId.includes(2) || sortFilters.housingTypesId.includes(6) || sortFilters.housingTypesId.includes(8);
            if (sortFilters.minRoomCount && !skipRoomCount && listing.manualListingData) {
                if (listing.manualListingData.roomCount && (listing.manualListingData.roomCount < sortFilters.minRoomCount)) return false;
            }

            // Фильтрация по цене
            if (sortFilters.priceFrom > 0 || sortFilters.priceTo > 0) {
                // Определяем тип объекта и получаем цену
                const isManual = !!listing.manualListingData;
                const manualData = listing.manualListingData;
                const aleanData = listing.aleanListingData;
                let calculatedPrice: number | null = null;
                let priceData: CatalogCalculatedPrices | null = null;

                if (isManual) {
                    const pricePeriods = manualData?.rooms?.[0]?.pricePeriods ?? manualData?.pricePeriods ?? [];
                    const listingMinPrice = manualData?.rooms?.[0]?.minPrice ?? listing.minPrice;
                    priceData = priceUtils.calculateManualPrices(
                        pricePeriods,
                        listingMinPrice,
                        bookingInfo.checkIn,
                        bookingInfo.checkOut
                    );
                    calculatedPrice = priceData?.dailyPrice ?? listingMinPrice;
                } else if (aleanData) {
                    const firstCategory = aleanData.RoomCategoryList?.filter(i => i.minPrice || i.pricePeriods.length > 0)[0];
                    priceData = priceUtils.calculateAleanPrices(
                        firstCategory?.pricePeriods ?? [],
                        firstCategory?.minPrice ?? null,
                        bookingInfo.checkIn,
                        bookingInfo.checkOut
                    );
                    calculatedPrice = priceData?.dailyPrice ?? firstCategory?.minPrice ?? null;
                }

                // Если не удалось рассчитать цену, используем минимальную цену объекта
                if (calculatedPrice === null) {
                    calculatedPrice = listing.minPrice;
                }

                // Проверяем соответствие ценовому диапазону
                if (sortFilters.priceFrom > 0 && calculatedPrice < sortFilters.priceFrom) {
                    return false;
                }
                if (sortFilters.priceTo > 0 && calculatedPrice > sortFilters.priceTo) {
                    return false;
                }
            }

            return true;
        });

        return filtered;
    }
}