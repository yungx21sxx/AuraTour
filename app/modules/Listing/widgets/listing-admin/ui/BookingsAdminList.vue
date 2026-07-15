<script setup lang="ts">
  import {
    mdiAccountOutline,
    mdiBedOutline,
    mdiCalendarMonthOutline,
    mdiCancel,
    mdiCashFast,
    mdiCashLock,
    mdiCheckCircle,
    mdiCheckCircleOutline,
    mdiChevronLeft,
    mdiChevronRight,
    mdiClockOutline,
    mdiClose,
    mdiFilterVariant,
    mdiHelpCircle,
    mdiPencil,
    mdiPhoneOutline,
    mdiPlus,
    mdiStarOutline,
    mdiTextBoxOutline,
    mdiTransfer,
    mdiWeatherNight,
  } from '@mdi/js';
  import type { BookingItemWithListingAdminResponse } from '~/modules/Admin/Booking/types/response.types';
  import useBooking from '~/modules/Booking/composables/useBooking';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import BookingCreateOrUpdateModal from '~/modules/Listing/features/booking-management/ui/BookingCreateOrUpdateModal.vue';
  import BookingCalendarModal from '~/modules/Listing/widgets/listing-admin/ui/BookingCalendarModal.vue';
  import type { ListingBookingItemAdminResponse } from '~/common/types/booking-admin';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import BtnSecondary from '~/common/ui/base/BtnSecondary.vue';
  import AleanBookingEditModal from '~/common/ui/booking/admin/AleanBookingEditModal.vue';

  import CreateCloseDatesModel from '~/modules/Listing/widgets/listing-admin/ui/CreateCloseDatesModel.vue';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import type { CloseDatesResponse } from '~~/shared/types/response/booking.response';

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

  function getAleanPaymentStatusText(status: string) {
    switch (status) {
      case 'WAITING_PREPAYMENT':
        return 'Ожидает предоплату';
      case 'PREPAID_OR_WAITING_MAIN':
        return 'Внесена предоплата';
      case 'PAID_FULL':
        return 'Полностью оплачено';
      case 'CANCELLED':
        return 'Отменено';
      default:
        return '';
    }
  }

  const { isMobile } = useDevice();

  const bookingCalendar = ref(false);

  const { beautifyDate } = useBooking();

  function getStatusText(status: string) {
    switch (status) {
      case 'PENDING':
        return 'В ожидании';
      case 'CONFIRMED':
        return 'Подтверждено';
      case 'CANCELLED':
        return 'Отменено';
      case 'COMPLETED':
        return 'Завершено';
      default:
        return 'Неизвестно';
    }
  }

  function getStatusIcon(status: string) {
    switch (status) {
      case 'PENDING':
        return mdiClockOutline;
      case 'CONFIRMED':
        return mdiCheckCircleOutline;
      case 'CANCELLED':
        return mdiCancel;
      case 'COMPLETED':
        return mdiCheckCircle;
      default:
        return mdiHelpCircle;
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'PENDING':
        return 'orange';
      case 'CONFIRMED':
        return 'green';
      case 'CANCELLED':
        return 'red';
      case 'COMPLETED':
        return 'blue';
      default:
        return 'grey';
    }
  }

  const bookingCreateOrUpdateModalOpen = ref(false);
  const bookingToUpdate = ref<ListingBookingItemAdminResponse | null>(null);

  const bookingCloseDatesModal = ref(false);

  const createBooking = () => {
    bookingToUpdate.value = null;
    bookingCreateOrUpdateModalOpen.value = true;
  };

  const updateBooking = (booking: ListingBookingItemAdminResponse) => {
    bookingToUpdate.value = booking;
    bookingCreateOrUpdateModalOpen.value = true;
  };

  const onSaveHandler = async () => {
    bookingCreateOrUpdateModalOpen.value = false;
    aleanBookingEditModalOpen.value = false;
    await refreshNuxtData('listing-bookings');
    aleanBookingEditModalOpen.value = false;
  };

  const aleanBookingToEdit = ref<BookingItemWithListingAdminResponse | null>(null);
  const aleanBookingEditModalOpen = ref(false);

  const deleteConfirmSnackBar = ref(false);

  const deleteBooking = async (bookingId: number) => {
    deleteConfirmSnackBar.value = false;
    await $fetch(`/api/bookings/${bookingId}`, {
      method: 'DELETE',
    });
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
        return await $fetch<CloseDatesResponse[]>(closedDatesUrl);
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

  const getRoomName = (booking: ListingBookingItemAdminResponse) => {
    if (booking.room) {
      return booking.room.name;
    }
    return 'Номер не указан';
  };

  const openAleanBookingEditModal = (booking: ListingBookingItemAdminResponse) => {
    aleanBookingEditModalOpen.value = true;
    aleanBookingToEdit.value = booking as unknown as BookingItemWithListingAdminResponse;
  };

  const currencyFormatter = new Intl.NumberFormat('ru-RU');

  function formatPrice(value?: number | null) {
    return `${currencyFormatter.format(value || 0)} руб.`;
  }

  function getGuestsCount(booking: ListingBookingItemAdminResponse) {
    return booking.adults + booking.childrens;
  }
</script>

<template>
  <BookingCreateOrUpdateModal
    v-model:is-open="bookingCreateOrUpdateModalOpen"
    :booking-to-update="bookingToUpdate"
    @on-save="onSaveHandler"
  />
  <AleanBookingEditModal
    v-if="aleanBookingToEdit"
    v-model:is-open="aleanBookingEditModalOpen"
    :booking="aleanBookingToEdit"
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
    <v-expansion-panels variant="accordion" multiple>
      <v-expansion-panel
        v-for="booking of paginatedBookings"
        :key="booking.id"
        elevation="0"
        class="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
      >
        <template #title>
          <div
            class="grid w-full grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-start"
          >
            <div class="flex min-w-0 items-start gap-4">
              <v-avatar color="#7059FF" size="52" class="shrink-0">
                {{ booking.userName.charAt(0) }}
              </v-avatar>

              <div class="min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <div class="truncate text-lg font-bold text-slate-900">
                    {{ booking.userName }} {{ booking.userSurname }}
                  </div>
                  <v-chip
                    v-if="booking.room"
                    size="small"
                    variant="tonal"
                    color="primary"
                    rounded="lg"
                  >
                    {{ getRoomName(booking) }}
                  </v-chip>
                  <v-chip
                    v-if="booking.isLandlordCreated"
                    size="small"
                    variant="tonal"
                    color="success"
                    rounded="lg"
                  >
                    Закрыто владельцем
                  </v-chip>
                </div>

                <div class="mt-3 flex flex-wrap gap-2">
                  <v-chip size="small" variant="outlined" rounded="lg">
                    <template #prepend>
                      <v-icon :icon="mdiCalendarMonthOutline" size="16" />
                    </template>
                    {{ beautifyDate(booking.checkIn) }} - {{ beautifyDate(booking.checkOut) }}
                  </v-chip>
                  <v-chip size="small" variant="outlined" rounded="lg">
                    <template #prepend>
                      <v-icon :icon="mdiWeatherNight" size="16" />
                    </template>
                    {{ booking.nightsCount }} ночей
                  </v-chip>
                  <v-chip size="small" variant="outlined" rounded="lg">
                    <template #prepend>
                      <v-icon :icon="mdiAccountOutline" size="16" />
                    </template>
                    {{ getGuestsCount(booking) }} гостей
                  </v-chip>
                </div>
              </div>
            </div>

            <div class="flex flex-col gap-2 lg:min-w-[220px]">
              <div v-if="!booking.aleanPaymentInfo" class="flex justify-start lg:justify-end">
                <v-chip
                  v-if="booking?.isLandlordCreated"
                  :prepend-icon="getStatusIcon('CONFIRMED')"
                  :color="getStatusColor('CONFIRMED')"
                  rounded="lg"
                >
                  Закрыто владельцем
                </v-chip>
                <v-chip
                  v-else
                  :prepend-icon="getStatusIcon(booking.status)"
                  :color="getStatusColor(booking.status)"
                  rounded="lg"
                >
                  {{ getStatusText(booking.status) }}
                </v-chip>
              </div>
              <div v-else class="flex justify-start lg:justify-end">
                <v-chip color="secondary" variant="tonal" rounded="lg">{{
                  getAleanPaymentStatusText(booking.aleanPaymentInfo?.paymentStatus)
                }}</v-chip>
              </div>

              <div class="grid grid-cols-2 gap-2">
                <div class="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3">
                  <div class="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                    Общая цена
                  </div>
                  <div class="mt-2 text-sm font-bold text-slate-900">
                    {{
                      booking.bonusApplied
                        ? formatPrice(booking.totalPriceWithBonus)
                        : formatPrice(booking.totalPrice)
                    }}
                  </div>
                </div>
                <div class="rounded-2xl border border-violet-200 bg-violet-50/80 p-3">
                  <div class="text-xs font-semibold uppercase tracking-wide text-violet-700">
                    Предоплата
                  </div>
                  <div class="mt-2 text-sm font-bold text-slate-900">
                    {{
                      booking.bonusApplied
                        ? formatPrice(booking.prepayWithBonus)
                        : formatPrice(booking.prepay)
                    }}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </template>
        <template #text>
          <div class="space-y-6 border-t border-slate-100 bg-slate-50/60 px-2 py-2 md:px-4 md:py-4">
            <div class="grid grid-cols-1 gap-4 xl:grid-cols-4">
              <div class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <div class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Дата создания
                </div>
                <div class="mt-2 text-base font-semibold text-slate-900">
                  {{ beautifyDate(booking.createdAt) }}
                </div>
              </div>

              <div class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <div class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Телефон
                </div>
                <div class="mt-2 flex items-center gap-2 text-base font-semibold text-slate-900">
                  <v-icon :icon="mdiPhoneOutline" size="18" class="text-slate-400" />
                  {{ booking.userPhone }}
                </div>
              </div>

              <div class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <div class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Гости
                </div>
                <div class="mt-2 text-base font-semibold text-slate-900">
                  {{ booking.adults }} взрослых<span v-if="booking.childrens > 0"
                    >, {{ booking.childrens }} детей</span
                  >
                </div>
              </div>

              <div class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
                <div class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Бонусы
                </div>
                <div class="mt-2 text-base font-semibold text-slate-900">
                  {{
                    booking.bonusApplied
                      ? `${booking.bonusAppliedCount} использовано`
                      : 'Не применялись'
                  }}
                </div>
              </div>
            </div>

            <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
              <v-card class="rounded-3xl border border-slate-200 bg-white shadow-sm" elevation="0">
                <v-card-text class="p-5">
                  <div class="mb-4 text-base font-semibold text-slate-900">Детали брони</div>

                  <v-list class="bg-transparent" density="compact">
                    <v-list-item v-if="booking.room" class="rounded-2xl">
                      <template #prepend>
                        <v-icon :icon="mdiBedOutline" class="text-slate-400" />
                      </template>
                      <v-list-item-title>{{ getRoomName(booking) }}</v-list-item-title>
                      <v-list-item-subtitle>Выбранный номер</v-list-item-subtitle>
                    </v-list-item>

                    <v-list-item class="rounded-2xl">
                      <template #prepend>
                        <v-icon :icon="mdiWeatherNight" class="text-slate-400" />
                      </template>
                      <v-list-item-title>{{ booking.nightsCount }}</v-list-item-title>
                      <v-list-item-subtitle>Количество ночей</v-list-item-subtitle>
                    </v-list-item>

                    <v-list-item v-if="booking.transfer" class="rounded-2xl">
                      <template #prepend>
                        <v-icon :icon="mdiTransfer" class="text-slate-400" />
                      </template>
                      <v-list-item-title>Да</v-list-item-title>
                      <v-list-item-subtitle>Трансфер</v-list-item-subtitle>
                    </v-list-item>

                    <v-list-item v-if="booking.comment" class="rounded-2xl">
                      <template #prepend>
                        <v-icon :icon="mdiTextBoxOutline" class="text-slate-400" />
                      </template>
                      <v-list-item-title class="whitespace-normal">{{
                        booking.comment
                      }}</v-list-item-title>
                      <v-list-item-subtitle>Комментарий</v-list-item-subtitle>
                    </v-list-item>

                    <v-list-item
                      v-if="booking.transfer && booking.transferComment"
                      class="rounded-2xl"
                    >
                      <template #prepend>
                        <v-icon :icon="mdiTransfer" class="text-slate-400" />
                      </template>
                      <v-list-item-title class="whitespace-normal">
                        {{ booking.transferComment }}
                      </v-list-item-title>
                      <v-list-item-subtitle>Комментарий к трансферу</v-list-item-subtitle>
                    </v-list-item>
                  </v-list>
                </v-card-text>
              </v-card>

              <v-card class="rounded-3xl border border-slate-200 bg-white shadow-sm" elevation="0">
                <v-card-text class="p-5">
                  <div class="mb-4 text-base font-semibold text-slate-900">Оплата</div>

                  <div class="space-y-3">
                    <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div class="flex items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                          <v-icon :icon="mdiCashFast" class="text-emerald-600" />
                          <div>
                            <div class="text-sm text-slate-500">Общая цена</div>
                            <div class="text-lg font-semibold text-slate-900">
                              {{
                                booking.bonusApplied
                                  ? formatPrice(booking.totalPriceWithBonus)
                                  : formatPrice(booking.totalPrice)
                              }}
                            </div>
                          </div>
                        </div>

                        <div
                          v-if="booking.bonusApplied"
                          class="line-through text-sm text-slate-400"
                        >
                          {{ formatPrice(booking.totalPrice) }}
                        </div>
                      </div>
                    </div>

                    <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                      <div class="flex items-center justify-between gap-3">
                        <div class="flex items-center gap-3">
                          <v-icon :icon="mdiCashLock" class="text-violet-600" />
                          <div>
                            <div class="text-sm text-slate-500">Предоплата</div>
                            <div class="text-lg font-semibold text-slate-900">
                              {{
                                booking.bonusApplied
                                  ? formatPrice(booking.prepayWithBonus)
                                  : formatPrice(booking.prepay)
                              }}
                            </div>
                          </div>
                        </div>

                        <div
                          v-if="booking.bonusApplied"
                          class="line-through text-sm text-slate-400"
                        >
                          {{ formatPrice(booking.prepay) }}
                        </div>
                      </div>
                    </div>

                    <div
                      v-if="booking.bonusApplied"
                      class="rounded-2xl border border-amber-200 bg-amber-50 p-4"
                    >
                      <div class="flex items-center gap-3">
                        <v-icon :icon="mdiStarOutline" class="text-amber-600" />
                        <div>
                          <div class="text-sm text-amber-700">Использовано бонусов</div>
                          <div class="mt-1 text-lg font-semibold text-slate-900">
                            {{ booking.bonusAppliedCount }}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </v-card-text>
              </v-card>
            </div>

            <div
              v-if="booking.user"
              class="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div class="mb-4 text-base font-semibold text-slate-900">
                Информация о пользователе
              </div>
              <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div class="rounded-2xl bg-slate-50 p-4">
                  <div class="text-sm text-slate-500">Пользователь</div>
                  <div class="mt-1 font-semibold text-slate-900">
                    {{ booking.user.name }} {{ booking.user.surname }}
                  </div>
                </div>
                <div class="rounded-2xl bg-slate-50 p-4">
                  <div class="text-sm text-slate-500">Email</div>
                  <div class="mt-1 font-semibold text-slate-900">{{ booking.user.email }}</div>
                </div>
                <div class="rounded-2xl bg-slate-50 p-4">
                  <div class="text-sm text-slate-500">Телефон</div>
                  <div class="mt-1 font-semibold text-slate-900">{{ booking.user.phone }}</div>
                </div>
              </div>

              <BtnPrimary
                v-if="access.fullAccess"
                :href="`/admin/user/${booking.user.id}`"
                class="mt-4"
              >
                Профиль пользователя
              </BtnPrimary>
            </div>

            <div class="flex flex-wrap gap-3 border-t border-slate-200 pt-4">
              <BtnSecondary
                v-if="listingSourceType === 'MANUAL'"
                :prepend-icon="mdiPencil"
                @click="updateBooking(booking)"
              >
                Редактировать
              </BtnSecondary>
              <BtnSecondary
                v-else
                :prepend-icon="mdiPencil"
                @click="openAleanBookingEditModal(booking)"
              >
                Редактировать
              </BtnSecondary>
              <v-btn
                variant="elevated"
                color="red"
                rounded="xl"
                :prepend-icon="mdiPencil"
                @click="deleteConfirmSnackBar = true"
              >
                Удалить
              </v-btn>

              <v-snackbar v-model="deleteConfirmSnackBar" multi-line>
                Точно хотите удалить?

                <template #actions>
                  <v-btn color="red" variant="text" class="mr-5" @click="deleteBooking(booking.id)">
                    Да
                  </v-btn>
                  <v-btn variant="text" @click="deleteConfirmSnackBar = false"> Нет </v-btn>
                </template>
              </v-snackbar>
            </div>
          </div>
        </template>
      </v-expansion-panel>
    </v-expansion-panels>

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
  :deep(.v-expansion-panel-title) {
    padding: 20px 24px;
  }

  :deep(.v-expansion-panel-text__wrapper) {
    padding: 0;
  }

  :deep(.v-list-item:hover) {
    background: rgba(248, 250, 252, 0.9);
  }

  @media (max-width: 768px) {
    .filter-section {
      .flex {
        flex-direction: column;
        align-items: stretch !important;
      }

      .booking-counter {
        justify-content: center;
        margin-top: 8px;
      }
    }
  }
</style>
