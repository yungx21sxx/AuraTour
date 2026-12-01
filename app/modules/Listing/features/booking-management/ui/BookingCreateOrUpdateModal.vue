<template>
  <AppModal
    v-model:open="isOpen"
    :title="bookingToUpdate ? 'Обновить бронирование' : 'Создать бронирование'"
    modal-class="max-w-[800px]"
  >
      <UForm :validate="validate" :state="state" @submit="onSubmit">
      <div class="p-4">
          <UAlert color="info" variant="subtle" v-if="isLandlordCreated">
            Добавляйте только подтвержденнные бронирования
          </UAlert>

          <div>
            <BtnPrimary block class="mb-4" @click="openUserSearchDialog">
              <UIcon name="i-lucide-search" class="size-5" />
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

          <UFormField name="userName" label="Имя" required>
            <UInput v-model="state.userName" class="w-full" />
          </UFormField>

          <UFormField name="userSurname" label="Фамилия">
            <UInput v-model="state.userSurname" class="w-full" />
          </UFormField>

          <UFormField name="userPatronymic" label="Отчество">
            <UInput v-model="state.userPatronymic" class="w-full" />
          </UFormField>

          <UFormField name="userPhone" label="Телефон" required>
            <UInput v-model="state.userPhone" class="w-full" />
          </UFormField>

          <UAlert color="info" variant="subtle">
            Можно ввести почту пользователя, чтобы выслать ему ваучер на бронирование.
          </UAlert>
          <UFormField name="userEmail" label="Почта (необязательно)">
            <UInput
              :model-value="state.userEmail ?? undefined"
              type="email"
              class="w-full"
              @update:model-value="state.userEmail = $event == null ? null : String($event)"
            />
          </UFormField>

          <USeparator />

          <UFormField v-if="!isLandlordCreated" name="status" label="Статус" required>
            <USelect
              v-model="state.status"
              :items="BOOKING_STATUS_OPTIONS.map((o) => ({ label: o.text, value: o.value }))"
              value-key="value"
              label-key="label"
            />
          </UFormField>

          <UFormField v-if="showRoomSelect" label="Выберите номер" required>
            <USelect
              :model-value="chosenRoomId ?? undefined"
              @update:model-value="chosenRoomId = $event == null ? null : Number($event)"
              :items="roomOptions.map((o) => ({ label: o.name, value: o.id }))"
              value-key="value"
              label-key="label"
            />
          </UFormField>

          <UCard class="dates mb-8" @click="datePickerModal = true">
            <UIcon name="i-lucide-calendar" class="size-5" />
            <span v-if="dateRange.start && dateRange.end">
              {{ formatDate(dateRange.start) }} - {{ formatDate(dateRange.end) }}
            </span>
            <span v-else>Выберите даты проживания</span>
          </UCard>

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

          <UFormField name="adults" label="Количество взрослых" required>
            <UInput v-model.number="state.adults" class="w-full" type="number" />
          </UFormField>

          <UFormField name="childrens" label="Количество детей">
            <UInput v-model.number="state.childrens" class="w-full" type="number" />
          </UFormField>

          <UFormField name="comment" label="Комментарий">
            <UTextarea v-model="state.comment" class="w-full" />
          </UFormField>

          <UCheckbox v-model="state.transfer" label="Требуется трансфер" />

          <UFormField v-if="state.transfer" name="transferComment" label="Комментарий к трансферу">
            <UTextarea v-model="state.transferComment" class="w-full" />
          </UFormField>
      </div>

      <div v-if="serverErrors.length > 0">
        <UAlert color="error" variant="subtle" v-for="(error, index) in serverErrors" :key="index">
          {{ error }}
        </UAlert>
      </div>

      <div class="flex gap-2 p-4">
        <div class="flex-1" />
        <UButton type="button" color="neutral" variant="ghost" @click="closeDialog">Отмена</UButton>
        <UButton :loading="pending" color="primary" type="submit">
          {{ bookingToUpdate ? 'Сохранить изменения' : 'Создать бронирование' }}
        </UButton>
      </div>
      </UForm>
  </AppModal>
</template>

<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
      import { useAuthUser } from '~/common/auth/useAuthUser';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import {
    applySelectedUserToFormData,
    BOOKING_STATUS_OPTIONS,
    buildBookingCreateDto,
    calculateBookingPrices,
    createBookingFormState,
    extractBookingErrorMessages,
    type BookingFormData,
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
  const emptyForm = createBookingFormState(null, 'MANUAL');
  const state = reactive<BookingFormData & { userEmail: string | null }>({
    ...emptyForm.formData,
    userEmail: emptyForm.userEmail,
  });
  const dateRange = ref<BookingFormState['dateRange']>(emptyForm.dateRange);
  const pending = ref(false);

  function validate(form: typeof state) {
    const errors: { name: string; message: string }[] = [];
    const name = form.userName.trim();
    if (!name) errors.push({ name: 'userName', message: 'Обязательное поле' });
    else if (name.length < 2) errors.push({ name: 'userName', message: 'Минимум 2 символа' });
    if (!form.userPhone) errors.push({ name: 'userPhone', message: 'Обязательное поле' });
    else if (!/^\+?\d{10,15}$/.test(form.userPhone)) {
      errors.push({ name: 'userPhone', message: 'Некорректный формат телефона' });
    }
    if (!isLandlordCreated.value && !form.status) {
      errors.push({ name: 'status', message: 'Обязательное поле' });
    }
    if (!form.adults) errors.push({ name: 'adults', message: 'Обязательное поле' });
    else if (form.adults < 1) errors.push({ name: 'adults', message: 'Минимальное значение 1' });
    if (form.childrens < 0) {
      errors.push({ name: 'childrens', message: 'Значение не может быть отрицательным' });
    }
    return errors;
  }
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

  function bookingFormData(): BookingFormData {
    return {
      userName: state.userName,
      userSurname: state.userSurname,
      userPatronymic: state.userPatronymic,
      userPhone: state.userPhone,
      status: state.status,
      adults: state.adults,
      childrens: state.childrens,
      comment: state.comment,
      transfer: state.transfer,
      transferComment: state.transferComment,
    };
  }

  function applyFormState(next: BookingFormState) {
    state.userName = next.formData.userName;
    state.userSurname = next.formData.userSurname;
    state.userPatronymic = next.formData.userPatronymic;
    state.userPhone = next.formData.userPhone;
    state.status = next.formData.status;
    state.adults = next.formData.adults;
    state.childrens = next.formData.childrens;
    state.comment = next.formData.comment;
    state.transfer = next.formData.transfer;
    state.transferComment = next.formData.transferComment;
    state.userEmail = next.userEmail;
    bonusApplied.value = next.bonusApplied;
    dateRange.value = next.dateRange;
    chosenRoomId.value = next.chosenRoomId;
    chosenUserId.value = next.chosenUserId;
    chosenUser.value = next.chosenUser;
  }

  function openUserSearchDialog() {
    isUserSearchDialogOpen.value = true;
  }

  function handleUserSelect(user: ListingBookingUserResponse) {
    const next = applySelectedUserToFormData(bookingFormData(), user);
    state.userName = next.userName;
    state.userSurname = next.userSurname;
    state.userPatronymic = next.userPatronymic;
    state.userPhone = next.userPhone;
    state.userEmail = user.email;
    chosenUserId.value = user.id;
    chosenUser.value = user;
  }

  function closeDialog() {
    isOpen.value = false;
    serverErrors.value = [];
  }

  async function onSubmit() {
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
        formData: bookingFormData(),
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
        userEmail: state.userEmail,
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
    background-color: var(--color-neutral-200);
    color: var(--color-secondary-900);
    margin-bottom: 16px;
  }

  .price {
    font-weight: 500;
    display: flex;
    gap: 8px;
  }

  .days {
    color: var(--color-secondary-900);
    line-height: 24px;
  }

  .price-block {
    color: var(--color-secondary-900);
    margin-bottom: 16px;
    display: flex;
    justify-content: space-between;
  }
</style>
