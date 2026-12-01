<script setup lang="ts">
  import BookingDetailsAdmin from '~/modules/Admin/Booking/components/BookingDetailsAdmin.vue';
  import BookingListCards from '~/modules/Admin/Booking/components/BookingListCards.vue';
  import BookingListFilters from '~/modules/Admin/Booking/components/BookingListFilters.vue';
  import BookingListSearch from '~/modules/Admin/Booking/components/BookingListSearch.vue';
  import BookingListSummary from '~/modules/Admin/Booking/components/BookingListSummary.vue';
  import BookingListTable from '~/modules/Admin/Booking/components/BookingListTable.vue';
  import BookingListToolbar from '~/modules/Admin/Booking/components/BookingListToolbar.vue';
  import useBookingListPage from '~/modules/Admin/Booking/composables/useBookingListPage';
  import { useMediaQuery } from '@vueuse/core';

  const {
    view,
    filtersOpen,
    selectedBooking,
    detailsOpen,
    openTableRow,
    selectedCityId,
    selectedManagerId,
    selectedStatuses,
    selectedSort,
    selectedSource,
    selectedHousingTypeId,
    checkInFrom,
    checkInTo,
    guestInput,
    selectedListingId,
    listingLookupLoading,
    cityOptions,
    housingTypeOptions,
    managerOptions,
    listingItems,
    activeFilterCount,
    resetFilters,
    isCheckInRange,
    setCheckInRange,
    onGuestInput,
    onListingSearch,
    sortBy,
    sortOrder,
    tablePage,
    tablePageSize,
    bookings,
    tableBookings,
    tableTotal,
    isCardsLoading,
    isTableLoading,
    isCardsEmpty,
    bookingsErrorMessage,
    summary,
    onLoadMore,
    onTableOptions,
    refreshBookings,
  } = useBookingListPage();

  const lgAndUp = useMediaQuery('(min-width: 1280px)');
</script>

<template>
  <div class="flex items-start" :class="lgAndUp && filtersOpen ? 'gap-6' : ''">
    <div class="min-w-0 flex-1 space-y-5">
      <div>
        <BookingListSummary :summary="summary" />
      </div>

      <BookingListSearch
        v-model:listing-id="selectedListingId"
        :listing-items="listingItems"
        :listing-lookup-loading="listingLookupLoading"
        :guest="guestInput"
        @search-listing="onListingSearch"
        @guest-input="onGuestInput"
      />

      <BookingListToolbar
        v-model:view="view"
        :active-filter-count="activeFilterCount"
        :filters-open="filtersOpen"
        @open-filters="filtersOpen = !filtersOpen"
      />

      <UAlert
        v-if="bookingsErrorMessage"
        color="error"
        variant="subtle"
        :description="bookingsErrorMessage"
      />

      <BookingListCards
        v-if="view === 'cards'"
        :bookings="bookings"
        :loading="isCardsLoading"
        :empty="isCardsEmpty"
        @load="onLoadMore"
        @update="refreshBookings"
      />
      <BookingListTable
        v-else
        :bookings="tableBookings"
        :total="tableTotal"
        :page="tablePage"
        :page-size="tablePageSize"
        :loading="isTableLoading"
        :sort-by="sortBy"
        :sort-order="sortOrder"
        @update:options="onTableOptions"
        @open="openTableRow"
      />
    </div>

    <BookingListFilters
      v-model:city-id="selectedCityId"
      v-model:manager-id="selectedManagerId"
      v-model:housing-type-id="selectedHousingTypeId"
      v-model:source="selectedSource"
      v-model:sort="selectedSort"
      v-model:statuses="selectedStatuses"
      v-model:check-in-from="checkInFrom"
      v-model:check-in-to="checkInTo"
      :open="filtersOpen"
      :active-filter-count="activeFilterCount"
      :city-options="cityOptions"
      :manager-options="managerOptions"
      :housing-type-options="housingTypeOptions"
      :is-today="isCheckInRange(0, 0)"
      :is-week="isCheckInRange(0, 6)"
      @close="filtersOpen = false"
      @reset="resetFilters"
      @range="setCheckInRange"
    />
  </div>

  <BookingDetailsAdmin
    v-if="selectedBooking"
    v-model:is-open="detailsOpen"
    :booking="selectedBooking"
    @on-update="refreshBookings"
  />
</template>
