<script setup lang="ts">
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import type { ListingBookingItemAdminResponse } from '~/common/types/booking-admin';
  import ListingBookingAdminItem from '~/modules/Listing/widgets/listing-admin/ui/ListingBookingAdminItem.vue';

  import { bookingCalendarColors } from '~/modules/Listing/widgets/listing-admin/ui/bookingCalendarColors';
  import CreateCloseDatesModel from '~/modules/Listing/widgets/listing-admin/ui/CreateCloseDatesModel.vue';
  import { useAuthUser } from '~/common/auth/useAuthUser';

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

  const bookingCloseDatesModal = ref(false);

  const canEditAvailability = computed(() => listingSourceType.value === 'MANUAL');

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
</script>

<template>
  <CreateCloseDatesModel v-model="bookingCloseDatesModal" />

  <div v-if="canEditAvailability" class="mb-4 flex flex-wrap gap-2">
    <UButton variant="outline" color="neutral" icon="i-lucide-plus" :to="createBookingTo">
      Создать бронирование
    </UButton>
    <UButton
      variant="outline"
      color="neutral"
      icon="i-lucide-calendar-x"
      @click="bookingCloseDatesModal = true"
    >
      Закрыть даты
    </UButton>
  </div>

  <ul class="mb-4 flex flex-wrap gap-x-4 gap-y-2">
    <li
      v-for="item in bookingCalendarColors"
      :key="item.id"
      class="flex items-center gap-2 text-sm text-secondary-800"
    >
      <span class="size-3 shrink-0 rounded-full" :class="item.swatch" />
      {{ item.label }}
    </li>
  </ul>

  <div>
    <div class="filter-section mb-6 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <div class="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div class="flex items-center gap-4">
          <USelect
            v-model="selectedStatus"
            :items="statusOptions.map((o) => ({ label: o.text, value: o.value }))"
            value-key="value"
            label-key="label"
            class="min-w-[220px]"
          />
        </div>
        <div class="booking-counter flex flex-wrap gap-2">
          <UBadge color="primary" variant="soft">Найдено броней: {{ filteredBookings.length }}</UBadge>
          <UBadge color="secondary" variant="soft">На странице: {{ paginatedBookings.length }}</UBadge>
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
          <UButton :disabled="currentPage === 1" variant="outline" size="sm" square @click="prevPage">
            <UIcon name="i-lucide-chevron-left" class="size-5" />
          </UButton>

          <template v-for="page in totalPages" :key="page">
            <UButton
              v-if="page === 1 || page === totalPages || Math.abs(page - currentPage) <= 1"
              :variant="page === currentPage ? 'solid' : 'outline'"
              :color="page === currentPage ? 'primary' : 'neutral'"
              size="sm"
              @click="goToPage(page)"
            >
              {{ page }}
            </UButton>
            <span v-else-if="page === currentPage - 2 || page === currentPage + 2" class="px-2"
              >...</span
            >
          </template>

          <UButton
            :disabled="currentPage === totalPages"
            variant="outline"
            size="sm"
            square
            @click="nextPage"
          >
            <UIcon name="i-lucide-chevron-right" class="size-5" />
          </UButton>
        </div>

        <div class="text-center mt-2 text-sm text-slate-500">
          Страница {{ currentPage }} из {{ totalPages }}
        </div>
      </div>
    </div>
  </div>
</template>
