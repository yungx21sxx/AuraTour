// Публичный API сущности объекта: документ и чистый расчёт цены.
export { default as useListing } from './model/useListing';
export { useListingStore } from './model/useListingStore';
export type { ListingDocument } from './model/useListingStore';
export { quoteAleanStay } from './lib/quoteAleanStay';
export { quoteManualStay } from './lib/quoteManualStay';
export type { AleanStayQuote } from './lib/quoteAleanStay';
export type { ManualStayQuote } from './lib/quoteManualStay';
