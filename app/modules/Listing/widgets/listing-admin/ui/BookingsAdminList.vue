<script setup lang="ts">
  import {
    mdiCalendarMonthOutline,
    mdiChevronLeft,
    mdiChevronRight,
    mdiClose,
    mdiFilterVariant,
    mdiPlus,
  } from '@mdi/js';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import BookingCreateOrUpdateModal from '~/modules/Listing/features/booking-management/ui/BookingCreateOrUpdateModal.vue';
  import BookingCalendarModal from '~/modules/Listing/widgets/listing-admin/ui/BookingCalendarModal.vue';
  import type { ListingBookingItemAdminResponse } from '~/common/types/booking-admin';
  import BtnSecondary from '~/common/ui/base/BtnSecondary.vue';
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

  const { isMobile } = useDevice();

  const bookingCalendar = ref(false);

  const bookingCreateOrUpdateModalOpen = ref(false);
  const bookingToUpdate = ref<ListingBookingItemAdminResponse | null>(null);

  const bookingCloseDatesModal = ref(false);

  const createBooking = () => {
    bookingToUpdate.value = null;
    bookingCreateOrUpdateModalOpen.value = true;
  };

  const onSaveHandler = async () => {
    bookingCreateOrUpdateModalOpen.value = false;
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
  <BookingCreateOrUpdateModal
    v-model:is-open="bookingCreateOrUpdateModalOpen"
    :booking-to-update="bookingToUpdate"
    @on-save="onSaveHandler"
  />
  <BookingCalendarModal
    v-model:is-open="bookingCalendar"
    :closed-dates="closedDates || []"
    :bookings="bookings"
  />
  <CreateCloseDatesModel v-model="bookingCloseDatesModal" />

  <div class="md:flex gap-4 mt-4">
    <v-btn
      v-if="listingSourceType === 'MANUAL'"
      :prepend-icon="mdiClose"
      color="tertiary"
      :block="isMobile"
      class="mb-4 text-center"
      @click="bookingCloseDatesModal = true"
      >Закрыть даты</v-btn
    >
    <v-btn
      v-if="listingSourceType === 'MANUAL'"
      :prepend-icon="mdiPlus"
      :block="isMobile"
      class="mb-4 text-center"
      @click="createBooking"
      >Создать бронирование</v-btn
    >
    <BtnSecondary
      :block="isMobile"
      class="mb-4 text-center"
      :prepend-icon="mdiCalendarMonthOutline"
      @click="bookingCalendar = true"
      >Открыть календарь</BtnSecondary
    >
  </div>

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
</template>

<style scoped lang="scss">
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
