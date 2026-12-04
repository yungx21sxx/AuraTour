import Fuse from 'fuse.js'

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
  я: 'ya'
}

function normalizeHotelSearch(value: string) {
  return value
    .toLowerCase()
    .normalize('NFC')
    .replace(/[а-яё]/g, letter => transliteration[letter] ?? letter)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/x/g, 'ks')
    .replace(/['’‘ʼ`´]/gu, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const fuseOptions = {
  threshold: 0.3,
  distance: 100,
  minMatchCharLength: 2,
  ignoreLocation: true,
  includeScore: true,
  shouldSort: true,
  findAllMatches: false,
  useExtendedSearch: false,
  isCaseSensitive: false,
  includeMatches: false,
  location: 0,
  getFn: Fuse.config.getFn
}

export function searchListingsByTitle<T extends { title: string }>(listings: T[], query: string) {
  const searchRecords = listings.map(original => ({
    original,
    searchTitle: normalizeHotelSearch(original.title)
  }))
  const originalQuery = query.trim().toLowerCase()
  const normalizedQuery = normalizeHotelSearch(query)
  const listingFuse = new Fuse(listings, {
    ...fuseOptions,
    threshold: 0.2,
    keys: ['title']
  })
  const normalizedFuse = new Fuse(searchRecords, {
    ...fuseOptions,
    threshold: 0.2,
    keys: ['searchTitle']
  })
  const originalResults = /[\p{L}\p{N}]/u.test(query)
    ? listingFuse.search(query)
    : []
  const normalizedResults = normalizedQuery
    ? normalizedFuse.search(normalizedQuery)
    : []
  const bestScores = new Map<number, number>()

  for (const result of [
    ...originalResults,
    ...normalizedResults
  ]) {
    bestScores.set(
      result.refIndex,
      Math.min(bestScores.get(result.refIndex) ?? Infinity, result.score ?? Infinity)
    )
  }

  return Array.from(bestScores, ([index, score]) => {
    const record = searchRecords[index]
    if (!record)
      return null

    const priority
      = record.original.title.trim().toLowerCase() === originalQuery
        ? 0
        : normalizedQuery && record.searchTitle === normalizedQuery
          ? 1
          : 2

    return {
      listing: record.original,
      score,
      priority,
      index
    }
  })
    .filter((item): item is NonNullable<typeof item> => item !== null)
    .sort((a, b) => a.priority - b.priority || a.score - b.score || a.index - b.index)
    .map(item => item.listing)
}
