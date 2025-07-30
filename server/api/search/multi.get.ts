import {ICitySearchItem, IListingTypeSearchItem, IHotelSearchItem, IMultiSearchResponse} from "~~/types/search.types";
import Fuse from "fuse.js";

export default defineEventHandler(async (event) => {
    const {query} = getQuery<Record<string, string>>(event);
    if (!query) {
        throw createError({statusCode: 400, message: 'Query not provided'})
    }
    const [cities, listingTypes, listings] = await Promise.all([
        SearchUtils.getCitiesWithCount(),
        SearchUtils.getListingTypesWithCount(),
        CacheUtils.getCachedSearchData()
    ])

    // Оптимизированные настройки Fuse.js для точного поиска с учетом одной опечатки
    const fuseOptions = {
        threshold: 0.3,            // Более строгий порог для точности (0.3 вместо 0.4)
        distance: 100,             // Увеличенное расстояние для лучшего поиска по всей строке
        minMatchCharLength: 2,     // Минимум 2 символа для совпадения
        ignoreLocation: true,      // Игнорируем позицию совпадения в строке
        includeScore: true,        // Включаем оценку для сортировки по релевантности
        shouldSort: true,          // Сортировка по релевантности
        findAllMatches: false,     // Останавливаемся на первом хорошем совпадении
        useExtendedSearch: false,  // Отключаем расширенный поиск для простоты
        // Настройки для обработки опечаток
        isCaseSensitive: false,    // Игнорируем регистр
        includeMatches: false,     // Не включаем детали совпадений для производительности
        maxPatternLength: 32,      // Максимальная длина паттерна поиска
        // Настройки алгоритма для одной опечатки
        location: 0,               // Начальная позиция поиска
        getFn: Fuse.config.getFn   // Стандартная функция получения значения
    }

    // === CITY SEARCH ===
    const cityFuse = new Fuse(cities, {
        ...fuseOptions,
        keys: [
            { name: 'cityName', weight: 0.8 },      // Основной вес на название города
            { name: 'regionName', weight: 0.2 }     // Меньший вес на регион
        ]
    })
    const cityResults = cityFuse.search(query).slice(0, 5)
    const matchedCities = cityResults.map(result => {
        const c = result.item
        return {
            id: c.id,
            cityName: c.cityName,
            regionName: c.regionName,
            slug: c.slug,
            listingsCount: c.listingsCount,
            minPrice: c.minPrice,
            seoPage: c.seoPage
        } as ICitySearchItem
    })

    // === LISTING TYPE SEARCH ===
    const typeFuse = new Fuse(listingTypes, {
        ...fuseOptions,
        keys: ['name']
    })
    const typeResults = typeFuse.search(query).slice(0, 5)
    const matchedTypes = typeResults.map(result => {
        const t = result.item
        return {
            id: t.id,
            name: t.name,
            slug: t.slug,
            listingsCount: t.listingsCount,
            seoPage: t.seoPage
        } as IListingTypeSearchItem
    })

    // === HOTEL/OBJECT SEARCH ===
    // Проверяем что listings не null перед использованием
    const validListings = listings || []
    const listingFuse = new Fuse(validListings, {
        ...fuseOptions,
        threshold: 0.2,  // Более строгий порог для названий отелей
        keys: ['title']
    })
    const hotelResults = listingFuse.search(query).slice(0, 10)
    const matchedHotels = hotelResults.map(result => {
        const l = result.item
        return {
            id: l.id,
            CID: l.CID,
            name: l.title,
            sourceType: l.sourceType,
        } as IHotelSearchItem
    })

    return {
        cities: matchedCities,
        listingTypes: matchedTypes,
        hotels: matchedHotels
    } as IMultiSearchResponse
})