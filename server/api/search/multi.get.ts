import type {
  ICitySearchItem,
  IHotelSearchItem,
  IListingTypeSearchItem,
  IMultiSearchResponse,
} from '#shared/types/response/search.response';
import Fuse from 'fuse.js';

export default defineEventHandler(async (event) => {
  const { query } = getQuery<Record<string, string>>(event);
  if (!query) {
    throw createError({ statusCode: 400, message: 'Query not provided' });
  }
  const [cities, listingTypes, listings] = await Promise.all([
    SearchUtils.getCitiesWithCount(),
    SearchUtils.getListingTypesWithCount(),
    CacheUtils.getCachedSearchData(),
  ]);

  // Оптимизированные настройки Fuse.js для точного поиска с учетом одной опечатки
  const fuseOptions = {
    threshold: 0.3, // Более строгий порог для точности (0.3 вместо 0.4)
    distance: 100, // Увеличенное расстояние для лучшего поиска по всей строке
    minMatchCharLength: 2, // Минимум 2 символа для совпадения
    ignoreLocation: true, // Игнорируем позицию совпадения в строке
    includeScore: true, // Включаем оценку для сортировки по релевантности
    shouldSort: true, // Сортировка по релевантности
    findAllMatches: false, // Останавливаемся на первом хорошем совпадении
    useExtendedSearch: false, // Отключаем расширенный поиск для простоты
    // Настройки для обработки опечаток
    isCaseSensitive: false, // Игнорируем регистр
    includeMatches: false, // Не включаем детали совпадений для производительности
    maxPatternLength: 32, // Максимальная длина паттерна поиска
    // Настройки алгоритма для одной опечатки
    location: 0, // Начальная позиция поиска
    getFn: Fuse.config.getFn, // Стандартная функция получения значения
  };

  // === CITY SEARCH ===
  const cityFuse = new Fuse(cities, {
    ...fuseOptions,
    keys: [
      { name: 'cityName', weight: 0.8 }, // Основной вес на название города
    ],
  });
  const cityResults = cityFuse.search(query).slice(0, 5);
  const matchedCities = cityResults.map((result) => {
    const c = result.item;
    return {
      id: c.id,
      cityName: c.cityName,
      regionName: c.regionName,
      slug: c.slug,
      listingsCount: c.listingsCount,
      minPrice: c.minPrice,
      seoPage: c.seoPage,
    } as ICitySearchItem;
  });

  // === LISTING TYPE SEARCH ===
  const typeFuse = new Fuse(listingTypes, {
    ...fuseOptions,
    keys: ['name'],
  });
  const typeResults = typeFuse.search(query).slice(0, 5);
  const matchedTypes = typeResults.map((result) => {
    const t = result.item;
    return {
      id: t.id,
      name: t.name,
      slug: t.slug,
      listingsCount: t.listingsCount,
      seoPage: t.seoPage,
    } as IListingTypeSearchItem;
  });

  // === HOTEL/OBJECT SEARCH ===
  function normalizeHotelSearch(value: string): string {
    const transliteration: Readonly<Record<string, string>> = {
      а: 'a',
      б: 'b',
      в: 'v',
      г: 'g',
      д: 'd',
      е: 'e',
      ё: 'e',
      ж: 'zh',
      з: 'z',
      и: 'i',
      й: 'y',
      к: 'k',
      л: 'l',
      м: 'm',
      н: 'n',
      о: 'o',
      п: 'p',
      р: 'r',
      с: 's',
      т: 't',
      у: 'u',
      ф: 'f',
      х: 'kh',
      ц: 'ts',
      ч: 'ch',
      ш: 'sh',
      щ: 'shch',
      ъ: '',
      ы: 'y',
      ь: '',
      э: 'e',
      ю: 'yu',
      я: 'ya',
    };

    return value
      .toLowerCase()
      .normalize('NFC')
      .replace(/[а-яё]/g, (letter) => transliteration[letter] ?? letter)
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replace(/x/g, 'ks')
      .replace(/['’‘ʼ`´]/gu, '')
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const validListings = listings ?? [];
  const searchRecords = validListings.map((original) => ({
    original,
    searchTitle: normalizeHotelSearch(original.title),
  }));
  const originalQuery = query.trim().toLowerCase();
  const normalizedQuery = normalizeHotelSearch(query);
  const listingFuse = new Fuse(validListings, {
    ...fuseOptions,
    threshold: 0.2,
    keys: ['title'],
  });
  const normalizedFuse = new Fuse(searchRecords, {
    ...fuseOptions,
    threshold: 0.2,
    keys: ['searchTitle'],
  });
  const originalResults = /[\p{L}\p{N}]/u.test(query) ? listingFuse.search(query) : [];
  const normalizedResults = normalizedQuery ? normalizedFuse.search(normalizedQuery) : [];

  // Both indexes preserve the cache array order; IDs may overlap across sources.
  const bestScores = new Map<number, number>();
  for (const result of [...originalResults, ...normalizedResults]) {
    bestScores.set(
      result.refIndex,
      Math.min(bestScores.get(result.refIndex) ?? Infinity, result.score ?? Infinity),
    );
  }

  const hotelResults = Array.from(bestScores, ([index, score]) => {
    const record = searchRecords[index]!;
    const priority =
      record.original.title.trim().toLowerCase() === originalQuery
        ? 0
        : normalizedQuery && record.searchTitle === normalizedQuery
          ? 1
          : 2;

    return { record, index, score, priority };
  })
    .sort((a, b) => a.priority - b.priority || a.score - b.score || a.index - b.index)
    .slice(0, 10);

  const matchedHotels: IHotelSearchItem[] = hotelResults.map(({ record }) => {
    const l = record.original;
    return {
      id: l.id,
      CID: l.CID,
      name: l.title,
      sourceType: l.sourceType,
    };
  });

  return {
    cities: matchedCities,
    listingTypes: matchedTypes,
    hotels: matchedHotels,
  } as IMultiSearchResponse;
});
