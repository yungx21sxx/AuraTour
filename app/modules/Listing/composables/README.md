# Listing Composables

This directory contains composables for managing listing pages in the AuraTour application.

## useListingPage

A unified composable that consolidates the common logic between different types of listing pages (Alean hotels and regular listings).

### Purpose

Previously, `AleanPageContent.vue` and `ListingPageContent.vue` had significant code duplication for:

- Page initialization (server-side and client-side)
- Booking data management
- SEO meta application
- Access control logic
- Statistics tracking
- Lifecycle management

This composable eliminates that duplication by providing a single source of truth for listing page behavior.

### Usage

```typescript
import useListingPage from '~/modules/Listing/composables/useListingPage';

// For Alean hotels
const aleanPage = useListingPage({
  target: 'page', // or 'modal'
  listingCID: 'HOTEL_CID',
  listingType: 'ALEAN',
});

// For regular listings
const regularPage = useListingPage({
  target: 'page', // or 'modal'
  listingId: 123,
  listingType: 'REGULAR',
});

// Initialize the page
await aleanPage.initializePage();
```

### Options

- `target`: `'page' | 'modal'` - Determines if this is a full page or modal view
- `listingId?: number` - ID for regular listings
- `listingCID?: string` - CID for Alean hotels
- `listingType?: 'REGULAR' | 'ALEAN'` - Type of listing (defaults to 'REGULAR')

### Returns

```typescript
interface UseListingPageReturn {
  // State
  isLoading: Ref<boolean>;
  error: Ref<Error | null>;
  mapLoaded: Ref<boolean>;
  dates: ComputedRef<{ checkIn: Date | null; checkOut: Date | null }>;
  access: ComputedRef<{ fullAccess: boolean; isListingOwner: boolean }>;
  shouldLoadAdminPanel: ComputedRef<boolean>;

  // Methods
  initializePage: () => Promise<void>;
  cleanup: () => void;

  // Composed data (from other composables)
  listing: any;
  aleanListing: any;
  mainListingData: any;
  listingBookingInfo: any;
  dateModal: any;
}
```

### Features

#### Automatic Initialization

- **Server-side rendering**: Fetches data during SSR for page mode
- **Client-side loading**: Handles loading states and error handling for modal mode
- **SEO optimization**: Automatically applies meta tags and structured data

#### Booking Management

- Creates booking info from current form state
- Watches for date/guest changes and updates URLs accordingly
- Handles different navigation patterns for page vs modal modes

#### Access Control

- Determines user permissions (admin, manager, owner)
- Controls visibility of admin panels and management features

#### Statistics Tracking

- Automatically increments view statistics for non-owners
- Handles errors gracefully

#### Lifecycle Management

- Sets up watchers for reactive updates
- Cleans up resources on component unmount
- Prevents memory leaks in modal mode

### Implementation Details

#### Type-Specific Behavior

**Alean Hotels**:

- Uses `AleanHotelDescription` type
- Calls `/api/alean/hotel/${CID}` endpoint
- Manages room availability through `getAleanAvailability`
- Uses different URL structure (`/hotel/${CID}`)

**Regular Listings**:

- Uses standard listing response type
- Calls `/api/listing/${ID}` endpoint
- Updates prices through `updateListingPrices`
- Uses standard URL structure (`/listing/${ID}`)

#### Watchers

The composable sets up different watchers based on listing type:

- **Alean**: Watches `listingBookingInfo` for availability updates
- **Regular**: Watches `dates` and `peopleCount` for price updates

Both handle URL updates and booking state synchronization.

#### Error Handling

- Network errors are caught and stored in `error` ref
- 404 errors are thrown as `createError` for proper Nuxt handling
- Statistics errors are logged but don't interrupt the flow

### Migration Guide

#### Before (AleanPageContent.vue)

```vue
<script setup>
  const {initListingData, aleanListing, ...} = useListing()
  const {parseBookingRouteQuery, ...} = useBooking()
  const {setListingBookingInfo, ...} = useListingBooking()

  // 100+ lines of initialization logic
  // Manual watcher setup
  // Manual cleanup
</script>
```

#### After

```vue
<script setup>
  const { isLoading, error, aleanListing, initializePage } = useListingPage({
    target: 'page',
    listingCID: props.listingCID,
    listingType: 'ALEAN',
  });

  // Server-side initialization
  if (target === 'page') {
    await initializePage();
  }
</script>
```

### Benefits

1. **Reduced Duplication**: ~200 lines of duplicated code eliminated
2. **Consistency**: Same behavior across different listing types
3. **Maintainability**: Single place to fix bugs and add features
4. **Type Safety**: Better TypeScript support with proper interfaces
5. **Performance**: Optimized loading patterns and memory management
6. **Testing**: Easier to test isolated composable logic

### Related Files

- `useListing.ts` - Core listing data management
- `useListingBooking.ts` - Booking form state
- `useBooking.ts` - Global booking state
- `../utils/index.ts` - Utility functions for listings
