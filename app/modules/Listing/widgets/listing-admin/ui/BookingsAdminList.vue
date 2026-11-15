<script setup lang="ts">
  import {
    mdiCalendarMonthOutline,
    mdiChevronDown,
    mdiChevronLeft,
    mdiChevronRight,
    mdiClose,
    mdiFilterVariant,
    mdiPlus,
  } from '@mdi/js';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import BookingCalendarModal from '~/modules/Listing/widgets/listing-admin/ui/BookingCalendarModal.vue';
  import type { ListingBookingItemAdminResponse } from '~/common/types/booking-admin';
  import ListingBookingAdminItem from '~/modules/Listing/widgets/listing-admin/ui/ListingBookingAdminItem.vue';

  import CreateCloseDatesModel from '~/modules/Listing/widgets/listing-admin/ui/CreateCloseDatesModel.vue';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import type { CloseDatesResponse } from '~~/shared/types/response/booking.response';
  import { apiFetch } from '~/common/api/client';

  const { mainListingData, listingSourceType } = useListing();

  const props = defineProps<{
    bookings: ListingBookingItemAdminResponse[];
  }>();

  const authUser = useAuthUser();

  // Pagination and filtering state
  const currentPage = ref(1);
  const itemsPerPage = 7;
  const selectedStatus = ref<string>('PENDING');

  // Available status options
  const statusOptions = [
    { value: 'ALL', text: 'Все статусы' },
    { value: 'PENDING', text: 'В ожидании' },
    { value: 'CONFIRMED', text: 'Подтверждено' },
    { value: 'CANCELLED', text: 'Отменено' },
    { value: 'COMPLETED', text: 'Завершено' },
    { value: 'LANDLORD_CREATED', text: 'Закрыто владельцем' },
  ];

  // Computed properties for filtering and pagination
  const filteredBookings = computed(() => {
    if (selectedStatus.value === 'ALL') {
      return props.bookings;
    }

    if (selectedStatus.value === 'LANDLORD_CREATED') {
      return props.bookings.filter((booking) => booking.isLandlordCreated);
    }

    return props.bookings.filter(
      (booking) => !booking.isLandlordCreated && booking.status === selectedStatus.value,
    );
  });

  const totalPages = computed(() => {
    return Math.ceil(filteredBookings.value.length / itemsPerPage);
  });

  const paginatedBookings = computed(() => {
    const start = (currentPage.value - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredBookings.value.slice(start, end);
  });

  // Reset pagination when filter changes
  watch(selectedStatus, () => {
    currentPage.value = 1;
  });

  // Pagination methods
  const goToPage = (page: number) => {
    if (page >= 1 && page <= totalPages.value) {
      currentPage.value = page;
    }
  };

  const nextPage = () => {
    if (currentPage.value < totalPages.value) {
      currentPage.value++;
    }
  };

  const prevPage = () => {
    if (currentPage.value > 1) {
      currentPage.value--;
    }
  };

  const access = computed(() => {
    const fullAccess = Boolean(
      authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role),
    );
    const isListingOwner = Boolean(
      authUser.value &&
      mainListingData.value?.owner &&
      authUser.value.id === mainListingData.value.owner.id,
    );

    return {
      fullAccess,
      isListingOwner,
    };
  });

  const bookingCalendar = ref(false);
  const bookingCloseDatesModal = ref(false);
  const listOpen = ref(false);

  const canEditAvailability = computed(() => listingSourceType.value === 'MANUAL');

  const pendingCount = computed(
    () =>
      props.bookings.filter((booking) => !booking.isLandlordCreated && booking.status === 'PENDING')
        .length,
  );

  function bookingsTitle(count: number) {
    const mod10 = count % 10;
    const mod100 = count % 100;

    if (mod10 === 1 && mod100 !== 11) {
      return `${count} бронь`;
    }

    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
      return `${count} брони`;
    }

    return `${count} броней`;
  }

  const bookingSummary = computed(() => bookingsTitle(props.bookings.length));
  const bookingDetail = computed(() => {
    if (listOpen.value) {
      return 'Скрыть список';
    }

    if (pendingCount.value === 0) {
      return 'Показать список';
    }

    return `Показать список, ${pendingCount.value} в ожидании`;
  });

  const createBookingTo = computed(() => ({
    path: '/admin/bookings/create',
    query: {
      listingId: mainListingData.value?.id ? String(mainListingData.value.id) : undefined,
      sourceType: listingSourceType.value ?? undefined,
      cid: mainListingData.value?.CID ?? undefined,
    },
  }));

  const onSaveHandler = async () => {
    await refreshNuxtData('listing-bookings');
  };

  const { data: closedDates } = await useAsyncData<CloseDatesResponse[]>(
    'closed-dates',
    async () => {
      if (!mainListingData.value || !mainListingData.value.id) {
        console.error('Ошибка: listing.value.id не определен');
        return [];
      }
      try {
        // Убедимся, что id передается как строка
        const listingId = String(mainListingData.value.id);
        const closedDatesUrl = `/api/bookings/closed-dates/${listingId}` as string;
        return await apiFetch<CloseDatesResponse[]>(closedDatesUrl);
      } catch (error) {
        console.error('Ошибка при получении закрытых дат:', error);
        // Добавляем более подробную информацию об ошибке
        console.error(
          'ID объекта:',
          mainListingData.value.id,
          'Тип:',
          typeof mainListingData.value.id,
        );
        return [];
      }
    },
  );
</script>

<template>
  <BookingCalendarModal
    v-model:is-open="bookingCalendar"
    :closed-dates="closedDates || []"
    :bookings="bookings"
  />
  <CreateCloseDatesModel v-model="bookingCloseDatesModal" />

  <section class="ledger" aria-label="Бронирования">
    <div class="ledger__bar">
      <button
        class="ledger__toggle"
        type="button"
        :aria-expanded="listOpen"
        @click="listOpen = !listOpen"
      >
        <v-icon
          class="ledger__chevron"
          :class="{ 'is-open': listOpen }"
          :icon="mdiChevronDown"
          size="20"
        />
        <span class="ledger__copy">
          <span class="ledger__label">{{ bookingSummary }}</span>
          <span class="ledger__detail">{{ bookingDetail }}</span>
        </span>
      </button>

      <div class="ledger__actions">
        <v-btn
          color="primary"
          variant="flat"
          :prepend-icon="mdiCalendarMonthOutline"
          @click="bookingCalendar = true"
        >
          Календарь
        </v-btn>
        <v-menu v-if="canEditAvailability" location="bottom end">
          <template #activator="{ props: menuProps }">
            <v-btn v-bind="menuProps" variant="text" :append-icon="mdiChevronDown">Ещё</v-btn>
          </template>
          <v-list density="compact" min-width="240">
            <v-list-item
              :prepend-icon="mdiPlus"
              title="Создать бронирование"
              :to="createBookingTo"
            />
            <v-list-item
              :prepend-icon="mdiClose"
              title="Закрыть даты"
              @click="bookingCloseDatesModal = true"
            />
          </v-list>
        </v-menu>
      </div>
    </div>
  </section>

  <div v-show="listOpen" class="mt-4">
    <!-- Filter and counter section -->
    <div class="filter-section mb-6 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div class="flex items-center gap-4">
          <v-select
            v-model="selectedStatus"
            :items="statusOptions"
            item-title="text"
            item-value="value"
            :prepend-inner-icon="mdiFilterVariant"
            label="Фильтр по статусу"
            variant="outlined"
            density="comfortable"
            rounded="xl"
            class="min-w-[220px]"
          ></v-select>
        </div>
        <div class="booking-counter flex flex-wrap gap-2">
          <v-chip color="primary" variant="tonal" rounded="lg">
            Найдено броней: {{ filteredBookings.length }}
          </v-chip>
          <v-chip color="secondary" variant="tonal" rounded="lg">
            На странице: {{ paginatedBookings.length }}
          </v-chip>
        </div>
      </div>
    </div>

    <h2 v-if="filteredBookings.length === 0" class="text-center text-slate-500">
      Бронированний пока нет.
    </h2>
    <div v-else>
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ListingBookingAdminItem
          v-for="booking of paginatedBookings"
          :key="booking.id"
          :booking="booking"
          :listing-source-type="listingSourceType"
          :can-manage="access.fullAccess || access.isListingOwner"
          :can-open-user="access.fullAccess"
          @updated="onSaveHandler"
        />
      </div>

      <!-- Pagination section -->
      <div
        v-if="totalPages > 1"
        class="pagination-section mt-6 rounded-3xl border border-slate-200 bg-white px-4 py-4 shadow-sm"
      >
        <div class="flex justify-center items-center gap-2">
          <v-btn
            :disabled="currentPage === 1"
            :icon="mdiChevronLeft"
            variant="outlined"
            size="small"
            @click="prevPage"
          ></v-btn>

          <template v-for="page in totalPages" :key="page">
            <v-btn
              v-if="page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1"
              :variant="page === currentPage ? 'elevated' : 'outlined'"
              :color="page === currentPage ? 'primary' : undefined"
              size="small"
              @click="goToPage(page)"
            >
              {{ page }}
            </v-btn>
            <span v-else-if="page === currentPage - 2 || page === currentPage + 2" class="px-2"
              >...</span
            >
          </template>

          <v-btn
            :disabled="currentPage === totalPages"
            :icon="mdiChevronRight"
            variant="outlined"
            size="small"
            @click="nextPage"
          ></v-btn>
        </div>

        <div class="text-center mt-2 text-sm text-slate-500">
          Страница {{ currentPage }} из {{ totalPages }}
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .ledger {
    margin-top: 16px;
    border: 1px solid var(--md3-outlineVariant);
    border-radius: 16px;
    background: var(--md3-surfaceContainerLowest);
  }

  .ledger__bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 8px;
  }

  .ledger__toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    min-height: 48px;
    padding: 6px 10px;
    border: 0;
    border-radius: 12px;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .ledger__toggle:hover {
    background: var(--md3-surfaceContainerLow);
  }

  .ledger__toggle:focus-visible {
    outline: 2px solid var(--md3-primary);
    outline-offset: 2px;
  }

  .ledger__chevron {
    flex: 0 0 auto;
    color: var(--md3-onSurfaceVariant);
    transition: transform 160ms ease;
  }

  .ledger__chevron.is-open {
    transform: rotate(180deg);
  }

  .ledger__copy {
    min-width: 0;
  }

  .ledger__label,
  .ledger__detail {
    display: block;
  }

  .ledger__label {
    font-size: 15px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--md3-onSurface);
  }

  .ledger__detail {
    margin-top: 2px;
    font-size: 13px;
    line-height: 1.4;
    color: var(--md3-onSurfaceVariant);
  }

  .ledger__actions {
    display: flex;
    flex: 0 0 auto;
    align-items: center;
    gap: 4px;
  }

  @media (max-width: 600px) {
    .ledger__bar {
      flex-direction: column;
      align-items: stretch;
    }

    .ledger__actions {
      justify-content: flex-end;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ledger__chevron {
      transition: none;
    }
  }

  @media (max-width: 768px) {
    .filter-section {
      .flex {
        flex-direction: column;
        align-items: stretch !important;
      }

      .booking-counter {
        justify-content: center;
      }
    }
  }
</style>
