import {ICitySearchItem, IListingTypeSearchItem, IHotelSearchItem, IMultiSearchResponse} from "~/types/search.types";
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

    const fuseOptions = {
        threshold: 0.4,            // Чем ближе к 0 — тем точнее, чем ближе к 1 — тем больше "расслабленности"
        distance: 40,             // Максимальное расстояние для сопоставления (чем больше, тем лояльнее)
        minMatchCharLength: 2,     // Минимум символов для совпадения
        // ignoreLocation: true,      // Игнорировать положение совпадения внутри строки
        // includeScore: true         // (необязательно) — если хочешь отсортировать по точности вручную
    }

    // === CITY SEARCH ===
    const cityFuse = new Fuse(cities, {
        ...fuseOptions,
        keys: ['cityName']
    })
    const matchedCities = cityFuse.search(query).slice(0, 5).map(result => {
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
    const matchedTypes = typeFuse.search(query).slice(0, 5).map(result => {
        const t = result.item
        return {
            id: t.id,
            name: t.name,
            slug: t.slug,
            listingsCount: t.listingsCount,
            minPrice: t.minPrice,
            seoPage: t.seoPage
        } as IListingTypeSearchItem
    })

    // === HOTEL/OBJECT SEARCH ===
    const listingFuse = new Fuse(listings, {
        ...fuseOptions,
        keys: ['title']
    })
    const matchedHotels = listingFuse.search(query).slice(0, 10).map(result => {
        const l = result.item
        return {
            id: l.id,
            name: l.title,
            minPrice: l.minPrice
        } as IHotelSearchItem
    })

    return {
        cities: matchedCities,
        listingTypes: matchedTypes,
        hotels: matchedHotels
    } as IMultiSearchResponse
})