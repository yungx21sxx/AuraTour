<template>
  <v-dialog v-model="isOpen" max-width="800px" :fullscreen="isMobile">
    <v-card>
      <v-toolbar>
        <v-btn :icon="mdiClose" @click="closeDialog" />
        <span class="text-h6">
          {{ bookingToUpdate ? 'Обновить бронирование' : 'Создать бронирование' }}
        </span>
      </v-toolbar>
      <v-card-text>
        <v-form ref="formRef" v-model="isFormValid">
          <v-alert v-if="isLandlordCreated" type="info" class="mb-4">
            Добавляйте только подтвержденнные бронирования
          </v-alert>

          <div>
            <BtnPrimary block :prepend-icon="mdiMagnify" class="mb-4" @click="openUserSearchDialog">
              {{ chosenUserId ? 'Обновить пользователя' : 'Найти пользователя' }}
            </BtnPrimary>
            <p class="mb-4 mt-4">
              Перед тем как вводить данные пользователя, попробуйте найти его в базе данных.
            </p>
          </div>

          <UserSearchDialog
            v-model:is-open="isUserSearchDialogOpen"
            @on-user-select="handleUserSelect"
          />

          <v-text-field
            v-model="formData.userName"
            label="Имя"
            :rules="[bookingFormRules.required, bookingFormRules.minLength(2)]"
            required
          />

          <v-text-field v-model="formData.userSurname" label="Фамилия" />

          <v-text-field v-model="formData.userPatronymic" label="Отчество" />

          <v-text-field
            v-model="formData.userPhone"
            label="Телефон"
            :rules="[bookingFormRules.required, bookingFormRules.phone]"
            required
          />

          <v-alert type="info" class="mb-4">
            Можно ввести почту пользователя, чтобы выслать ему ваучер на бронирование.
          </v-alert>
          <v-text-field v-model="userEmail" label="Почта (необязательно)" type="email" />

          <v-divider />

          <v-select
            v-if="!isLandlordCreated"
            v-model="formData.status"
            label="Статус"
            :items="BOOKING_STATUS_OPTIONS"
            item-title="text"
            item-value="value"
            :rules="[bookingFormRules.required]"
            required
          />

          <v-select
            v-if="showRoomSelect"
            v-model="chosenRoomId"
            :items="roomOptions"
            item-title="name"
            item-value="id"
            label="Выберите номер"
            required
          />

          <v-card class="dates mb-8" @click="datePickerModal = true">
            <v-icon :icon="mdiCalendarMonthOutline" />
            <span v-if="dateRange.start && dateRange.end">
              {{ formatDate(dateRange.start) }} - {{ formatDate(dateRange.end) }}
            </span>
            <span v-else>Выберите даты проживания</span>
          </v-card>

          <DateRangePickModal v-model:range="dateRangeModel" v-model:is-open="datePickerModal" />

          <div v-if="calculatedPrices">
            <div class="price-block">
              <span class="days">Предоплата:</span>
              <div v-if="chosenUser && chosenUser.bonusPoints > 0 && bonusApplied" class="price">
                <span>{{ calculatedPrices.prepayWithBonus.toLocaleString() }} руб.</span>
                <div class="line-through">{{ calculatedPrices.prepay.toLocaleString() }} руб.</div>
              </div>
              <span v-else class="price">{{ calculatedPrices.prepay.toLocaleString() }} руб.</span>
            </div>
            <div class="price-block">
              <span class="days">За {{ formatDays(calculatedPrices.nightsCount) }}</span>
              <div v-if="chosenUser && chosenUser.bonusPoints > 0 && bonusApplied" class="price">
                <span>{{ calculatedPrices.totalPriceWithBonus.toLocaleString() }} руб.</span>
                <span class="line-through"
                  >{{ calculatedPrices.totalPrice.toLocaleString() }} руб.</span
                >
              </div>
              <span v-else class="price">
                {{ calculatedPrices.totalPrice.toLocaleString() }} руб.
              </span>
            </div>
          </div>

          <v-text-field
            v-model.number="formData.adults"
            label="Количество взрослых"
            type="number"
            min="1"
            :rules="[bookingFormRules.required, bookingFormRules.minValue(1)]"
            required
          />

          <v-text-field
            v-model.number="formData.childrens"
            label="Количество детей"
            type="number"
            min="0"
            :rules="[bookingFormRules.nonNegative]"
          />

          <v-textarea v-model="formData.comment" label="Комментарий" />

          <v-checkbox v-model="formData.transfer" label="Требуется трансфер" />

          <v-textarea
            v-if="formData.transfer"
            v-model="formData.transferComment"
            label="Комментарий к трансферу"
          />
        </v-form>
      </v-card-text>

      <div v-if="serverErrors.length > 0">
        <v-alert v-for="(error, index) in serverErrors" :key="index" type="error">
          {{ error }}
        </v-alert>
      </div>

      <v-card-actions>
        <v-spacer />
        <v-btn color="grey" @click="closeDialog">Отмена</v-btn>
        <v-btn :loading="pending" color="primary" :disabled="!isFormValid" @click="onSubmit">
          {{ bookingToUpdate ? 'Сохранить изменения' : 'Создать бронирование' }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
  import { mdiCalendarMonthOutline, mdiClose, mdiMagnify } from '@mdi/js';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import {
    applySelectedUserToFormData,
    BOOKING_STATUS_OPTIONS,
    bookingFormRules,
    buildBookingCreateDto,
    calculateBookingPrices,
    createBookingFormState,
    extractBookingErrorMessages,
    type BookingFormState,
    type EditableListingBooking,
  } from '~/modules/Listing/features/booking-management/model/bookingCreateOrUpdateModal';
  import { ListingBookingApi } from '~/modules/Listing/entities/booking/api/listingBookingApi';
  import { formatDate } from '~/common/lib/listing/dates';
  import type { ListingBookingUserResponse } from '~/common/types/booking-admin';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import DateRangePickModal from '~/common/ui/base/DateRangePickModal.vue';
  import UserSearchDialog from '~/common/ui/booking/admin/UserSearchDialog.vue';
  import { formatDays } from '#shared/utils/wordForms';

  type FormValidationResult = {
    valid: boolean;
  };

  type FormInstance = {
    validate: () => Promise<FormValidationResult>;
  };

  type RoomOption = {
    id: number;
    name: string;
  };

  const props = defineProps<{
    bookingToUpdate: EditableListingBooking | null;
  }>();

  const isOpen = defineModel<boolean>('isOpen');
  const emit = defineEmits<{
    (event: 'onSave'): void;
  }>();

  const { mainListingData, listingSourceType, listing, aleanListing } = useListing();
  const { isMobile } = useDevice();
  const authUser = useAuthUser();

  const isLandlordCreated = computed(() =>
    Boolean(authUser.value && ['LANDLORD', 'TOURIST'].includes(authUser.value.role)),
  );
  const showRoomSelect = computed(() => Boolean(mainListingData.value?.isHotelType));

  const isUserSearchDialogOpen = ref(false);
  const datePickerModal = ref(false);
  const chosenRoomId = ref<number | null>(null);
  const chosenUserId = ref<number | null>(null);
  const chosenUser = ref<ListingBookingUserResponse | null>(null);
  const bonusApplied = ref(false);
  const userEmail = ref<string | null>(null);
  const formData = ref<BookingFormState['formData']>(
    createBookingFormState(null, 'MANUAL').formData,
  );
  const dateRange = ref<BookingFormState['dateRange']>(
    createBookingFormState(null, 'MANUAL').dateRange,
  );
  const formRef = ref<FormInstance | null>(null);
  const isFormValid = ref(false);
  const pending = ref(false);
  const serverErrors = ref<string[]>([]);
  const dateRangeModel = computed({
    get: () => ({
      start: dateRange.value.start || new Date(),
      end: dateRange.value.end || dateRange.value.start || new Date(),
    }),
    set: (value: { start: Date; end: Date }) => {
      dateRange.value = value;
    },
  });

  const roomOptions = computed<RoomOption[]>(() => {
    if (!showRoomSelect.value) {
      return [];
    }

    if (listingSourceType.value === 'MANUAL') {
      return listing.value?.rooms.map((room) => ({ id: room.id, name: room.name })) || [];
    }

    return (
      aleanListing.value?.RoomCategoryList.map((room) => ({
        id: room.id,
        name: room.RoomCategoryName || room.RoomTypeName || `Категория ${room.id}`,
      })) || []
    );
  });

  const selectedPriceSource = computed(() => {
    if (listingSourceType.value === 'MANUAL') {
      if (!listing.value) {
        return null;
      }

      const selectedRoom =
        listing.value.rooms.find((room) => room.id === chosenRoomId.value) || null;

      return {
        sourceType: 'MANUAL' as const,
        pricePeriods: selectedRoom?.pricePeriods || listing.value.pricePeriods,
        minPrice: selectedRoom?.minPrice || listing.value.minPrice,
      };
    }

    if (!aleanListing.value) {
      return null;
    }

    const selectedRoom =
      aleanListing.value.RoomCategoryList.find((room) => room.id === chosenRoomId.value) || null;

    if (!selectedRoom) {
      return null;
    }

    return {
      sourceType: 'ALEAN' as const,
      minPrice: selectedRoom.minPrice,
    };
  });

  const calculatedPrices = computed(() =>
    calculateBookingPrices({
      bookingToUpdate: props.bookingToUpdate,
      dateRange: dateRange.value,
      priceSource: selectedPriceSource.value,
      bonusApplied: bonusApplied.value,
      chosenUser: chosenUser.value,
    }),
  );

  watch(
    () => [props.bookingToUpdate, listingSourceType.value] as const,
    ([booking, sourceType]) => {
      applyFormState(createBookingFormState(booking, sourceType));
      serverErrors.value = [];
    },
    { immediate: true },
  );

  function applyFormState(state: BookingFormState) {
    formData.value = state.formData;
    userEmail.value = state.userEmail;
    bonusApplied.value = state.bonusApplied;
    dateRange.value = state.dateRange;
    chosenRoomId.value = state.chosenRoomId;
    chosenUserId.value = state.chosenUserId;
    chosenUser.value = state.chosenUser;
  }

  function openUserSearchDialog() {
    isUserSearchDialogOpen.value = true;
  }

  function handleUserSelect(user: ListingBookingUserResponse) {
    formData.value = applySelectedUserToFormData(formData.value, user);
    userEmail.value = user.email;
    chosenUserId.value = user.id;
    chosenUser.value = user;
  }

  function closeDialog() {
    isOpen.value = false;
    serverErrors.value = [];
  }

  async function onSubmit() {
    if (!formRef.value) {
      serverErrors.value = ['Форма не инициализирована'];
      return;
    }

    const { valid } = await formRef.value.validate();
    if (!valid) {
      return;
    }

    if (!dateRange.value.start || !dateRange.value.end) {
      serverErrors.value = ['Не указаны даты.'];
      return;
    }

    if (!calculatedPrices.value) {
      serverErrors.value = ['Не удалось рассчитать стоимость бронирования.'];
      return;
    }

    const listingId =
      listingSourceType.value === 'MANUAL'
        ? listing.value?.id || null
        : aleanListing.value?.id || null;

    if (!listingId) {
      serverErrors.value = ['Не удалось определить объект бронирования.'];
      return;
    }

    try {
      pending.value = true;
      serverErrors.value = [];

      const dto = buildBookingCreateDto({
        formData: formData.value,
        dateRange: {
          start: dateRange.value.start,
          end: dateRange.value.end,
        },
        chosenUserId: chosenUserId.value,
        chosenUser: chosenUser.value,
        bonusApplied: bonusApplied.value,
        calculatedPrices: calculatedPrices.value,
        listingId,
        roomId: chosenRoomId.value,
        userEmail: userEmail.value,
      });

      if (props.bookingToUpdate) {
        await ListingBookingApi.updateBooking(dto, props.bookingToUpdate.id);
      } else {
        await ListingBookingApi.createBooking(dto);
      }

      applyFormState(createBookingFormState(null, listingSourceType.value));
      emit('onSave');
    } catch (error: unknown) {
      serverErrors.value = extractBookingErrorMessages(error);
    } finally {
      pending.value = false;
    }
  }
</script>

<style scoped>
  .dates {
    width: 100%;
    border-radius: 8px;
    box-shadow: none !important;
    padding: 12px 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    @apply bg-md3-surfaceVariant text-md3-onSurface;
    margin-bottom: 16px;
  }

  .price {
    font-weight: 500;
    display: flex;
    gap: 8px;
  }

  .days {
    @apply text-md3-onSurface;
    line-height: 24px;
  }

  .price-block {
    @apply text-md3-onSurface;
    margin-bottom: 16px;
    display: flex;
    justify-content: space-between;
  }
</style>
