// Не useState: payload страницы объекта затирает его и «Назад» всегда выключена.
export const listingFromCatalog = ref(false)
export const catalogScrollY = ref(0)

export function isCatalogPath(path: string) {
  return path === '/search' || path.startsWith('/search/')
}

export function isListingPath(path: string) {
  return path.startsWith('/listing/') || path.startsWith('/hotel/')
}

export function useListingFromCatalog() {
  return listingFromCatalog
}
