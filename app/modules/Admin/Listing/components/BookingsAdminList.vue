<script setup lang="ts">
  import { ListingBookingApi } from '~/modules/Admin/Listing/api/listingBookingApi';
  import useListing from '~/modules/Listing/composables/useListing';
  import useBooking from '~/modules/Booking/composables/useBooking';
  import {
    mdiCalendarMonthOutline,
    mdiClockOutline,
    mdiCheckCircle,
    mdiCancel,
    mdiCheckCircleOutline,
    mdiHelpCircle,
    mdiPencil,
    mdiClose,
    mdiPlus,
    mdiChevronLeft,
    mdiChevronRight,
    mdiFilterVariant,
  } from '@mdi/js';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';
  import BtnSecondary from '~/modules/Common/UI/BtnSecondary.vue';
  import BookingCreateOrUpdateModal from '~/modules/Admin/Listing/components/BookingCreateOrUpdateModal.vue';
  import type { ListingBookingItemAdminResponse } from '~/modules/Admin/Listing/types/response.types';
  import BookingCalendarModal from '~/modules/Admin/Listing/components/BookingCalendarModal.vue';
  import AleanBookingEditModal from '~/modules/Admin/Booking/components/AleanBookingEditModal.vue';

  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import CreateCloseDatesModel from '~/modules/Admin/Booking/components/CreateCloseDatesModel.vue';
  import type { CloseDatesResponse } from '~~/types/booking.types';

  const { mainListingData, listing, aleanListing, listingSourceType } = useListing();

  const props = defineProps<{
    bookings: ListingBookingItemAdminResponse[];
  }>();

  const authUser = useAuthUser();

  // Pagination and filtering state
  const currentPage = ref(1);
  const itemsPerPage = 7;
  const selectedStatus = ref<string>('ALL');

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
    const fullAccess = authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role);
    const isListingOwner =
      authUser.value &&
      mainListingData.value.owner &&
      authUser.value.id === mainListingData.value.owner.id;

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

  const aleanBookingToEdit = ref<ListingBookingItemAdminResponse | null>(null);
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
        return await $fetch(`/api/bookings/closed-dates/${listingId}`);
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
    aleanBookingToEdit.value = booking;
  };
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
  <div class="filter-section mb-6">
    <div class="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
      <div class="flex items-center gap-4">
        <v-select
          v-model="selectedStatus"
          :items="statusOptions"
          item-title="text"
          item-value="value"
          :prepend-inner-icon="mdiFilterVariant"
          label="Фильтр по статусу"
          variant="outlined"
          density="compact"
          class="min-w-[200px]"
        ></v-select>
      </div>
      <div class="booking-counter">
        <v-chip color="primary" variant="elevated">
          Найдено броней: {{ filteredBookings.length }}
        </v-chip>
      </div>
    </div>
  </div>

  <h2 v-if="filteredBookings.length === 0" class="text-center">Бронированний пока нет.</h2>
  <div v-else>
    <v-expansion-panels>
      <v-expansion-panel v-for="booking of paginatedBookings" :key="booking.id">
        <template #title>
          <div class="header">
            <v-avatar color="#7059FF">
              {{ booking.userName.charAt(0) }}
            </v-avatar>
            <div class="header__info">
              <div class="header__name">{{ booking.userName }} {{ booking.userSurname }}</div>
              <div class="header__dates">
                <v-icon
                  color="onSurfaceVariant"
                  small
                  class="mr-1"
                  :icon="mdiCalendarMonthOutline"
                ></v-icon>
                {{ beautifyDate(booking.checkIn) }} - {{ beautifyDate(booking.checkOut) }}
              </div>
              <div v-if="!booking.aleanPaymentInfo" class="header__status">
                <v-chip
                  v-if="booking?.isLandlordCreated"
                  :prepend-icon="getStatusIcon('CONFIRMED')"
                  :color="getStatusColor('CONFIRMED')"
                  >Закрыто владельцем</v-chip
                >
                <v-chip
                  v-else
                  :prepend-icon="getStatusIcon(booking.status)"
                  :color="getStatusColor(booking.status)"
                  >{{ getStatusText(booking.status) }}</v-chip
                >
              </div>
              <div v-else class="header__status">
                <v-chip>{{
                  getAleanPaymentStatusText(booking.aleanPaymentInfo?.paymentStatus)
                }}</v-chip>
              </div>
            </div>
          </div>
        </template>
        <template #text>
          <!-- Дополнительная информация -->
          <div class="details">
            <div class="details__item">
              <strong>Дата создания:</strong> {{ beautifyDate(booking.createdAt) }}
            </div>
            <div v-if="booking.room" class="details__item">
              <strong>Выбранный номер:</strong> {{ getRoomName(booking) }}
            </div>
            <div class="details__item"><strong>Телефон:</strong> {{ booking.userPhone }}</div>
            <div class="details__item"><strong>Взрослые:</strong> {{ booking.adults }}</div>
            <div v-if="booking.childrens > 0" class="details__item">
              <strong>Дети:</strong> {{ booking.childrens }}
            </div>
            <div v-if="booking.comment" class="details__item">
              <strong>Комментарий:</strong> {{ booking.comment }}
            </div>
            <div v-if="booking.transfer" class="details__item">
              <strong>Трансфер:</strong> Да
              <div v-if="booking.transferComment">
                <strong>Комментарий к трансферу:</strong> {{ booking.transferComment }}
              </div>
            </div>
            <div class="details__item">
              <strong>Количество ночей:</strong> {{ booking.nightsCount }}
            </div>
            <div v-if="booking.bonusApplied" class="details__item details__item_bonus">
              <strong>Общая цена:</strong> <span>{{ booking.totalPriceWithBonus }} руб.</span
              ><strike>{{ booking.totalPrice }} руб.</strike>
            </div>
            <div v-else class="details__item">
              <strong>Общая цена:</strong> {{ booking.totalPrice }} руб.
            </div>
            <div v-if="booking.bonusApplied" class="details__item details__item_bonus">
              <strong>Предоплата:</strong> <span>{{ booking.prepayWithBonus }} руб.</span
              ><strike>{{ booking.prepay }} руб.</strike>
            </div>
            <div v-else class="details__item">
              <strong>Предоплата:</strong> {{ booking.prepay }} руб.
            </div>
            <div v-if="booking.bonusApplied" class="details__item">
              <strong>Использовано бонусов:</strong> {{ booking.bonusAppliedCount }}
            </div>
            <!-- Информация о пользователе -->
            <div v-if="booking.user" class="details__user">
              <v-divider class="my-4"></v-divider>
              <h3>Информация о пользователе</h3>
              <div class="details__item">
                <strong>Пользователь:</strong> {{ booking.user.name }} {{ booking.user.surname }}
              </div>
              <div class="details__item"><strong>Email:</strong> {{ booking.user.email }}</div>
              <div class="details__item"><strong>Телефон:</strong> {{ booking.user.phone }}</div>
              <!--							<div class="details__item">-->
              <!--								<strong>Бонусные баллы:</strong> {{ booking.user.bonusPoints }}-->
              <!--							</div>-->
              <BtnPrimary
                v-if="access.fullAccess"
                :href="`/admin/user/${booking.user.id}`"
                class="mt-4 mb-4"
                >Профиль пользователя</BtnPrimary
              >
            </div>
            <v-divider></v-divider>
            <BtnSecondary
              v-if="listingSourceType === 'MANUAL'"
              class="mt-4"
              :prepend-icon="mdiPencil"
              @click="updateBooking(booking)"
              >Редактировать</BtnSecondary
            >
            <BtnSecondary
              v-else
              class="mt-4"
              :prepend-icon="mdiPencil"
              @click="openAleanBookingEditModal(booking)"
              >Редактировать</BtnSecondary
            >
            <v-btn
              variant="elevated"
              color="red"
              class="mt-4"
              :prepend-icon="mdiPencil"
              @click="deleteConfirmSnackBar = true"
              >Удалить</v-btn
            >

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
        </template>
      </v-expansion-panel>
    </v-expansion-panels>

    <!-- Pagination section -->
    <div v-if="totalPages > 1" class="pagination-section mt-6">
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

      <div class="text-center mt-2 text-sm text-gray-600">
        Страница {{ currentPage }} из {{ totalPages }}
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .header {
    display: flex;
    align-items: center;
  }

  .header__info {
    margin-left: 16px;
  }

  .header__name {
    font-weight: bold;
    font-size: 18px;
  }

  .header__dates,
  .header__status {
    font-size: 14px;
    @apply text-md3-onSurfaceVariant;
    display: flex;
    align-items: center;
    margin-top: 8px;
  }

  .details {
    margin-top: 16px;
  }

  .details__item {
    margin-bottom: 8px;
    > * {
      margin-right: 8px;
    }
  }

  .details__user h3 {
    margin-bottom: 12px;
  }

  .filter-section {
    background: rgba(112, 89, 255, 0.05);
    border-radius: 12px;
    padding: 16px;
    border: 1px solid rgba(112, 89, 255, 0.1);
  }

  .booking-counter {
    display: flex;
    align-items: center;
  }

  .pagination-section {
    background: rgba(0, 0, 0, 0.02);
    border-radius: 12px;
    padding: 16px;
    border: 1px solid rgba(0, 0, 0, 0.1);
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
