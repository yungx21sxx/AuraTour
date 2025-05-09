import {prisma} from "~/server/service/prisma.service";
import {Prisma} from "@prisma/client";
import {FiltersDTO} from "~/types/dto.types";
import {BookingInfoDTO} from "~/modules/Booking/types/dto.types";

const listingWithIncludes = Prisma.validator<Prisma.ListingDefaultArgs>()({
    include: {
        pricePeriods: true,
        photos: true,
        coords: { select: { longitude: true, width: true } },
        amenities: { include: { amenity: true } },
        food: { include: { food: true } },
        city: { include: { region: true } },
        _count: { select: { rooms: true } },
        reviews: { select: { rating: true } },
        rooms: { include: { pricePeriods: true } },
        infrastructure: { include: { infrastructure: true } }
    },
});

export type ListingWithAllRelations = Prisma.ListingGetPayload<typeof listingWithIncludes>;


export class CacheUtils {
    static async updateCache() {
        const storage = useStorage('listings');
        const listings = await prisma.listing.findMany({
            include: {
                pricePeriods: true,
                photos: true,
                coords: { select: { longitude: true, width: true } },
                amenities: { include: { amenity: true } },
                food: { include: { food: true } },
                city: { include: { region: true } },
                _count: { select: { rooms: true } },
                reviews: { select: { rating: true } }, // Включаем отзывы сразу
                rooms: { include: { pricePeriods: true } }, // Включаем комнаты сразу
                infrastructure: { include: { infrastructure: true } }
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
            if (sortFilters.minRoomCount && !skipRoomCount) {
                if (listing.badCount < sortFilters.minRoomCount) return false;
            }

            return true;
        });

        return filtered;
    }
}