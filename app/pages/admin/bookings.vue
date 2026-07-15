<template>
  <v-container class="py-6">
    <div class="flex flex-col gap-6">
      <div class="flex flex-col gap-2">
        <h1 class="text-3xl font-semibold text-slate-900">Бронирования</h1>
        <p class="text-sm text-slate-500">
          Найдено: {{ totalCount }} {{ totalCount === 1 ? 'бронирование' : 'бронирований' }}
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        <v-autocomplete
          v-model="selectedCityId"
          :items="cityOptions"
          item-title="cityName"
          item-value="id"
          label="Город"
          hide-details
          clearable
        />

        <v-select
          v-model="selectedManagerId"
          :items="managerOptions"
          item-title="fullName"
          item-value="id"
          label="Менеджер"
          hide-details
          clearable
        />

        <v-select
          v-model="selectedStatus"
          :items="statusOptions"
          item-title="label"
          item-value="value"
          label="Статус"
          hide-details
          clearable
        />

        <v-select
          v-model="selectedSortBy"
          :items="sortOptions"
          item-title="label"
          item-value="value"
          label="Сортировка"
          hide-details
        />
      </div>

      <v-alert v-if="bookingsErrorMessage" type="error" variant="tonal">
        {{ bookingsErrorMessage }}
      </v-alert>

      <div v-if="isInitialLoading" class="flex justify-center py-12">
        <v-progress-circular indeterminate color="primary" />
      </div>

      <v-alert
        v-else-if="isEmptyState"
        type="info"
        variant="tonal"
        text="По текущим фильтрам бронирования не найдены"
      />

      <v-infinite-scroll v-else mode="intersect" margin="200" color="primary" @load="onLoadMore">
        <div class="space-y-6">
          <v-expansion-panels>
            <FullBookingItemAdmin
              v-for="booking in bookings"
              :key="booking.id"
              :booking="booking"
              @on-update="onBookingsUpdate"
            />
          </v-expansion-panels>
        </div>
      </v-infinite-scroll>
    </div>
  </v-container>
</template>

<script lang="ts" setup>
  import type {
    BookingAdminListItemResponse,
    BookingAdminListResponse,
    BookingSortField,
    BookingStatus,
  } from '#shared/types/response/booking.response';
  import { computed, ref, watch } from 'vue';
  import { apiFetch } from '~/common/api/client';
  import { SCOPES } from '~/common/auth/scopes';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import FullBookingItemAdmin from '~/modules/Admin/Booking/components/FullBookingItemAdmin.vue';
  import useSearch from '~/modules/Booking/composables/useSearch';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });

  interface CityOption {
    id: number;
    cityName: string;
  }

  interface ManagerOption {
    id: number;
    fullName: string;
  }

  interface StatusOption {
    value: BookingStatus;
    label: string;
  }

  interface SortOption {
    value: BookingSortField;
    label: string;
  }

  interface BookingListFilters {
    cityId: number | null;
    managerId: number | null;
    status: BookingStatus | null;
    sortBy: BookingSortField;
  }

  type InfiniteScrollDoneStatus = 'ok' | 'empty' | 'loading' | 'error';

  interface InfiniteScrollLoadEvent {
    done: (status: InfiniteScrollDoneStatus) => void;
  }

  const BOOKINGS_PAGE_SIZE = 10;

  const statusOptions: StatusOption[] = [
    { value: 'PENDING', label: 'Ожидает подтверждения' },
    { value: 'CONFIRMED', label: 'Подтверждено' },
    { value: 'CANCELLED', label: 'Отменено' },
    { value: 'COMPLETED', label: 'Завершено' },
  ];

  const sortOptions: SortOption[] = [
    { value: 'createdAt', label: 'По дате создания' },
    { value: 'checkIn', label: 'По дате заселения' },
  ];

  const authUser = useAuthUser();
  const queryCache = useQueryCache();
  const search = useSearch();

  const selectedCityId = ref<number | null>(null);
  const selectedManagerId = ref<number | null>(null);
  const selectedStatus = ref<BookingStatus | null>('PENDING');
  const selectedSortBy = ref<BookingSortField>('createdAt');

  const cityOptions = computed<CityOption[]>(() =>
    search.cities.value.map((city) => ({
      id: city.id,
      cityName: city.cityName,
    })),
  );

  const managersQuery = useQuery<ManagerOption[]>({
    key: () => ['admin', 'booking-filters', 'managers'],
    query: () => apiFetch<ManagerOption[]>('/api/users/load-managers'),
    staleTime: 1000 * 60 * 10,
  });

  const managerOptions = computed(() => managersQuery.data.value ?? []);

  watch(
    () => authUser.value,
    (user) => {
      if (user?.role === 'MANAGER' && selectedManagerId.value === null) {
        selectedManagerId.value = user.id;
      }
    },
    { immediate: true },
  );

  const bookingFilters = computed<BookingListFilters>(() => ({
    cityId: selectedCityId.value,
    managerId: selectedManagerId.value,
    status: selectedStatus.value,
    sortBy: selectedSortBy.value,
  }));

  function buildBookingListKey() {
    const filters = bookingFilters.value;

    return [
      'admin',
      'booking-list',
      filters.cityId ?? 'ALL',
      filters.managerId ?? 'ALL',
      filters.status ?? 'ALL',
      filters.sortBy,
    ] as const;
  }

  function buildBookingParams(page: number) {
    const filters = bookingFilters.value;

    return {
      page,
      pageSize: BOOKINGS_PAGE_SIZE,
      sortBy: filters.sortBy,
      ...(filters.cityId !== null ? { cityId: filters.cityId } : {}),
      ...(filters.managerId !== null ? { managerId: filters.managerId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
    };
  }

  const bookingsQuery = useInfiniteQuery<BookingAdminListResponse, Error, number>({
    key: buildBookingListKey,
    initialPageParam: 1,
    query: ({ pageParam }) =>
      apiFetch<BookingAdminListResponse>('/api/bookings/all', {
        params: buildBookingParams(pageParam),
      }),
    getNextPageParam: (lastPage) =>
      lastPage.page * lastPage.pageSize < lastPage.totalCount ? lastPage.page + 1 : null,
    staleTime: 1000 * 30,
  });

  const bookings = computed<BookingAdminListItemResponse[]>(
    () => bookingsQuery.data.value?.pages.flatMap((page) => page.bookings) ?? [],
  );

  const totalCount = computed(() => bookingsQuery.data.value?.pages[0]?.totalCount ?? 0);
  const isInitialLoading = computed(
    () => bookingsQuery.isPending.value && bookings.value.length === 0,
  );
  const isEmptyState = computed(
    () => !isInitialLoading.value && !bookingsErrorMessage.value && bookings.value.length === 0,
  );

  function readErrorMessage(error: unknown) {
    if (!error || typeof error !== 'object') {
      return '';
    }

    const errorRecord = error as {
      data?: { statusMessage?: string; message?: string };
      statusMessage?: string;
      message?: string;
    };

    return (
      errorRecord.data?.statusMessage ||
      errorRecord.data?.message ||
      errorRecord.statusMessage ||
      errorRecord.message ||
      ''
    );
  }

  const bookingsErrorMessage = computed(() => {
    if (!bookingsQuery.error.value) {
      return '';
    }

    return readErrorMessage(bookingsQuery.error.value) || 'Не удалось загрузить бронирования';
  });

  async function onLoadMore({ done }: InfiniteScrollLoadEvent) {
    if (bookingsQuery.isLoading.value || bookingsQuery.isPending.value) {
      done('ok');
      return;
    }

    if (!bookingsQuery.hasNextPage.value) {
      done('empty');
      return;
    }

    try {
      await bookingsQuery.loadNextPage();
      done(bookingsQuery.hasNextPage.value ? 'ok' : 'empty');
    } catch {
      done('error');
    }
  }

  async function onBookingsUpdate() {
    await queryCache.invalidateQueries({ key: ['admin', 'booking-list'] }, 'all');
  }
</script>
