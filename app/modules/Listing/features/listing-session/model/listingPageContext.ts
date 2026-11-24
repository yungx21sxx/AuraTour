// Контекст страницы объекта для виджетов шапки, комнат, карты и сайдбара.
// Виджет не ходит в три стора сам: он читает document, stay и quote.

import type { Stay } from '#shared/booking/stayQuery';
import type { ComputedRef, InjectionKey, Ref } from 'vue';
import type { AleanStayQuote } from '~/modules/Listing/entities/listing/lib/quoteAleanStay';
import type { AleanTourQuote } from '~/modules/Listing/entities/listing/lib/quoteAleanTour';
import type { ManualStayQuote } from '~/modules/Listing/entities/listing/lib/quoteManualStay';
import type { ListingDocument } from '~/modules/Listing/entities/listing/model/useListingStore';

export interface ListingAccess {
  fullAccess: boolean;
  isListingOwner: boolean;
}

export type ListingPageQuote =
  | ({ source: 'MANUAL' } & ManualStayQuote)
  | ({ source: 'ALEAN' } & AleanStayQuote)
  | ({ source: 'ALEAN' } & AleanTourQuote);

export interface ListingPageContext {
  document: Ref<ListingDocument | null>;
  stay: ComputedRef<Stay>;
  quote: ComputedRef<ListingPageQuote | null>;
  access: ComputedRef<ListingAccess>;
  openDatePicker: () => void;
  datePickerOpen: Ref<boolean>;
  availability: {
    isLoading: ComputedRef<boolean>;
    hasResolved: ComputedRef<boolean>;
    hasError: ComputedRef<boolean>;
    mode: ComputedRef<'stay' | 'tour'>;
    stayHasOffers: ComputedRef<boolean>;
  };
}

export const listingPageContextKey: InjectionKey<ListingPageContext> = Symbol('listing-page');

export function provideListingPageContext(context: ListingPageContext) {
  provide(listingPageContextKey, context);
}

export function useListingPageContext() {
  const context = inject(listingPageContextKey);

  if (!context) {
    throw new Error('Страница объекта не подключена');
  }

  return context;
}
