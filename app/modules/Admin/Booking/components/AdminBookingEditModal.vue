<template>
  <AppModal
    v-model:open="isOpen"
    :title="bookingToUpdate ? 'Обновить бронирование' : 'Создать бронирование'"
    modal-class="max-w-[600px]"
  >
        <UForm
          :validate="validate"
          :state="formData"
          class="flex min-h-0 flex-1 flex-col"
          @submit="onSubmit"
        >
        <div class="min-h-0 flex-1 overflow-y-auto p-4">
            <div>
              <BtnPrimary block class="mb-4" @click="openUserSearchDialog">
                <UIcon name="i-lucide-search" class="size-5" />
                {{ chosenUserId ? 'Обновить пользователя' : 'Найти пользователя' }}
              </BtnPrimary>
              <p class="mt-4 mb-4">
                Перед тем как вводить данные пользователя, попробуйте найти его в базе данных.
              </p>
            </div>
            <UserSearchDialog
              v-model:is-open="isUserSearchDialogOpen"
              @on-user-select="handleUserSelect"
            />

            <UFormField name="userName" label="Имя" class="mb-4 w-full" required>
              <UInput v-model="formData.userName" class="w-full" />
            </UFormField>

            <UFormField name="userSurname" label="Фамилия" class="mb-4 w-full">
              <UInput v-model="formData.userSurname" class="w-full" />
            </UFormField>

            <UFormField name="userPatronymic" label="Отчество" class="mb-4 w-full">
              <UInput v-model="formData.userPatronymic" class="w-full" />
            </UFormField>

            <UFormField name="userPhone" label="Телефон" class="mb-4 w-full" required>
              <UInput v-model="formData.userPhone" class="w-full" />
            </UFormField>

            <UFormField
              v-if="showStatusField"
              name="status"
              label="Статус"
              class="mb-4 w-full"
              required
            >
              <USelect
                v-model="formData.status"
                class="w-full"
                :items="
                  ADMIN_BOOKING_STATUS_OPTIONS.map((option) => ({
                    label: option.text,
                    value: option.value,
                  }))
                "
                value-key="value"
                label-key="label"
              />
            </UFormField>

            <UFormField v-if="showRoomSelect" label="Выберите номер" class="mb-4 w-full" required>
              <USelect
                :model-value="chosenRoomId ?? undefined"
                class="w-full"
                @update:model-value="chosenRoomId = $event == null ? null : Number($event)"
                :items="roomOptions.map((room) => ({ label: room.name, value: room.id }))"
                value-key="value"
                label-key="label"
              />
            </UFormField>
            <button type="button" class="dates" @click="datePickerModal = true">
              <UIcon name="i-lucide-calendar" class="size-6" />
              <span v-if="dateRange.start && dateRange.end"
                >{{ formatDate(dateRange.start) }} - {{ formatDate(dateRange.end) }}</span
              >
              <span v-else>Выберите даты проживания</span>
            </button>

            <DateRangePickModal v-model:range="dateRangeModel" v-model:is-open="datePickerModal" />

            <div v-if="calculatedPrices">
              <div class="price-block">
                <span class="days">Предоплата:</span>
                <div
                  v-if="calculatedPrices && chosenUser && chosenUser.bonusPoints > 0 && bonusApplied"
                  class="price"
                >
                  <span>{{ calculatedPrices.prepayWithBonus.toLocaleString() }} руб.</span>
                  <div class="line-through">{{ calculatedPrices.prepay.toLocaleString() }} руб.</div>
                </div>
                <span v-else class="price">{{ calculatedPrices.prepay.toLocaleString() }} руб.</span>
              </div>
              <div class="price-block">
                <span class="days">За {{ formatDays(calculatedPrices.nightsCount) }}</span>
                <div
                  v-if="calculatedPrices && chosenUser && chosenUser.bonusPoints > 0 && bonusApplied"
                  class="price"
                >
                  <span>{{ calculatedPrices.totalPriceWithBonus.toLocaleString() }} руб.</span>
                  <div class="line-through">
                    {{ calculatedPrices.totalPrice.toLocaleString() }} руб.
                  </div>
                </div>
                <span v-else class="price"
                  >{{ calculatedPrices.totalPrice.toLocaleString() }} руб.</span
                >
              </div>
            </div>

            <UFormField name="adults" label="Количество взрослых" class="mb-4 w-full" required>
              <UInput v-model.number="formData.adults" class="w-full" type="number" />
            </UFormField>

            <UFormField name="childrens" label="Количество детей" class="mb-4 w-full">
              <UInput v-model.number="formData.childrens" class="w-full" type="number" />
            </UFormField>

            <UFormField name="comment" label="Комментарий" class="mb-4 w-full">
              <UTextarea v-model="formData.comment" class="w-full" />
            </UFormField>

            <UCheckbox v-model="formData.transfer" label="Требуется трансфер" color="primary" />

            <UFormField
              v-if="formData.transfer"
              name="transferComment"
              label="Комментарий к трансферу"
              class="mt-4 w-full"
            >
              <UTextarea v-model="formData.transferComment" class="w-full" />
            </UFormField>
        </div>

        <div v-if="serverErrors.length > 0" class="px-4 pt-2 text-center text-error">
          <ul>
            <li v-for="(error, index) in serverErrors" :key="index">
              {{ error }}
            </li>
          </ul>
        </div>

        <div class="flex shrink-0 justify-end gap-2 p-4">
          <UButton type="button" color="neutral" @click="closeDialog">Отмена</UButton>
          <UButton type="submit" color="primary">
            {{ bookingToUpdate ? 'Сохранить изменения' : 'Создать бронирование' }}
          </UButton>
        </div>
        </UForm>
  </AppModal>
</template>

<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
  import type { ManualListingDataResponse } from '#shared/types/response/listing.response';
    import {
    ADMIN_BOOKING_STATUS_OPTIONS,
    applySelectedUserToAdminBookingFormData,
    buildAdminBookingDto,
    createAdminBookingDateRange,
    createAdminBookingFormData,
    extractAdminBookingErrorMessages,
    type AdminBookingFormData,
    type AdminBookingStatus,
  } from '~/modules/Admin/Booking/model/adminBookingEditModal';
  import type { BookingItemWithListingAdminResponse } from '~/modules/Admin/Booking/types/response.types';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { ListingBookingApi } from '~/modules/Listing/entities/booking/api/listingBookingApi';
  import { calculatePrices } from '~/common/lib/listing/calculatePrices';
  import { PREPAY_PERCENT } from '~/common/lib/listing/constants';
  import { formatDate } from '~/common/lib/listing/dates';
  import type { ListingBookingUserResponse } from '~/common/types/booking-admin';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import DateRangePickModal from '~/common/ui/base/DateRangePickModal.vue';
    import UserSearchDialog from '~/common/ui/booking/admin/UserSearchDialog.vue';
  import { formatDays } from '#shared/utils/wordForms';

  const { isMobile } = useDevice();

  const isUserSearchDialogOpen = ref(false);

  function openUserSearchDialog() {
    isUserSearchDialogOpen.value = true;
  }

  const authUser = useAuthUser();

  const props = defineProps<{
    bookingToUpdate: BookingItemWithListingAdminResponse;
  }>();

  const { data: listing } = await useFetch<ManualListingDataResponse>(
    `/api/listing/${props.bookingToUpdate.listing.id}`,
  );

  const isOpen = defineModel<boolean>('isOpen');
  const emit = defineEmits<{
    (event: 'onSave'): void;
  }>();

  const dateRange = ref<{ start: Date | null; end: Date | null }>({
    start: null,
    end: null,
  });
  const datePickerModal = ref(false);

  const chosenRoomId = ref<number | null>(null);
  const chosenUserId = ref<number | null>(null);
  const chosenUser = ref<ListingBookingUserResponse | null>(null);
  const bonusApplied = ref(false);
  const bookingToUpdate = computed(() => props.bookingToUpdate);
  const listingData = computed(() => listing.value ?? null);
  const showRoomSelect = computed(() => Boolean(listingData.value?.isHotelType));
  const roomOptions = computed(() => listingData.value?.rooms || []);
  const dateRangeModel = computed({
    get: () => ({
      start: dateRange.value.start || new Date(),
      end: dateRange.value.end || dateRange.value.start || new Date(),
    }),
    set: (value: { start: Date; end: Date }) => {
      dateRange.value = value;
    },
  });

  const chosenRoom = computed(() => {
    if (!chosenRoomId.value || !listingData.value) {
      return null;
    }

    return listingData.value.rooms.find((room) => room.id === chosenRoomId.value) || null;
  });

  const calculatedPrices = computed(() => {
    if (!dateRange.value.start || !dateRange.value.end || !listingData.value) {
      return null;
    }

    const withBonus = bonusApplied.value && chosenUser.value && chosenUser.value?.bonusPoints > 0;

    const pricePeriods = chosenRoom.value
      ? chosenRoom.value.pricePeriods
      : listingData.value.pricePeriods;

    const minPrice = chosenRoom.value ? chosenRoom.value.minPrice : listingData.value.minPrice;

    const calculationResult = calculatePrices(
      pricePeriods,
      minPrice,
      dateRange.value.start,
      dateRange.value.end,
    );

    if (!calculationResult) {
      return null;
    }

    const { totalPrice, nightsCount, dailyPrice } = calculationResult;
    const prepay = parseInt((totalPrice * PREPAY_PERCENT).toFixed(0), 10);

    const userBonusPoints = chosenUser.value?.bonusPoints || 0;
    const totalPriceWithBonus = withBonus ? totalPrice - userBonusPoints : totalPrice;
    const prepayWithBonus = withBonus
      ? parseInt((totalPriceWithBonus * PREPAY_PERCENT).toFixed(0), 10)
      : prepay;

    return {
      totalPrice,
      nightsCount,
      dailyPrice,
      prepay,
      totalPriceWithBonus,
      prepayWithBonus,
    };
  });

  const formData = ref<AdminBookingFormData>(
    createAdminBookingFormData(props.bookingToUpdate, 'PENDING'),
  );

  const showStatusField = computed(
    () => Boolean(authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role)),
  );

  function validate(form: AdminBookingFormData) {
    const errors: { name: string; message: string }[] = [];
    const name = form.userName.trim();
    if (!name) errors.push({ name: 'userName', message: 'Обязательное поле' });
    else if (name.length < 2) errors.push({ name: 'userName', message: 'Минимум 2 символа' });
    if (!form.userPhone) errors.push({ name: 'userPhone', message: 'Обязательное поле' });
    else if (!/^\+?\d{10,15}$/.test(form.userPhone)) {
      errors.push({ name: 'userPhone', message: 'Некорректный формат телефона' });
    }
    if (showStatusField.value && !form.status) {
      errors.push({ name: 'status', message: 'Обязательное поле' });
    }
    if (!form.adults) errors.push({ name: 'adults', message: 'Обязательное поле' });
    else if (form.adults < 1) errors.push({ name: 'adults', message: 'Минимальное значение 1' });
    if (form.childrens < 0) {
      errors.push({ name: 'childrens', message: 'Значение не может быть отрицательным' });
    }
    return errors;
  }

  function handleUserSelect(user: ListingBookingUserResponse) {
    formData.value = applySelectedUserToAdminBookingFormData(formData.value, user);
    chosenUserId.value = user.id;
    chosenUser.value = user;
  }

  const bookingStatus = computed<AdminBookingStatus>(() => {
    if (authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role)) {
      return bookingToUpdate.value.status;
    }

    return 'CONFIRMED';
  });

  function initializeForm() {
    formData.value = createAdminBookingFormData(bookingToUpdate.value, bookingStatus.value);
    dateRange.value = createAdminBookingDateRange(bookingToUpdate.value);
    chosenRoomId.value = bookingToUpdate.value.room ? bookingToUpdate.value.room.id : null;
    chosenUserId.value = bookingToUpdate.value.user ? bookingToUpdate.value.user.id : null;
    chosenUser.value = bookingToUpdate.value.user;
    bonusApplied.value = bookingToUpdate.value.bonusApplied;
  }

  initializeForm();

  function closeDialog() {
    isOpen.value = false;
  }

  const pending = ref(false);
  const serverErrors = ref<string[]>([]);

  async function onSubmit() {
    if (!dateRange.value.start || !dateRange.value.end) {
      serverErrors.value = ['Не указаны даты.'];
      return;
    }

    if (!calculatedPrices.value || !listingData.value) {
      serverErrors.value = ['Не удалось рассчитать стоимость бронирования.'];
      return;
    }

    try {
      pending.value = true;
      serverErrors.value = [];

      const dto = buildAdminBookingDto({
        formData: formData.value,
        dateRange: {
          start: dateRange.value.start,
          end: dateRange.value.end,
        },
        chosenUserId: chosenUserId.value,
        chosenUser: chosenUser.value,
        chosenRoomId: chosenRoomId.value,
        bonusApplied: bonusApplied.value,
        listingId: listingData.value.id,
        calculatedPrices: calculatedPrices.value,
      });

      if (bookingToUpdate.value) {
        await ListingBookingApi.updateBooking(dto, bookingToUpdate.value.id);
      } else {
        await ListingBookingApi.createBooking(dto);
      }

      emit('onSave');
    } catch (error: unknown) {
      serverErrors.value = extractAdminBookingErrorMessages(error);
    } finally {
      pending.value = false;
    }
  }
</script>

<style scoped>
  .dates {
    width: 100%;
    border: 0;
    cursor: pointer;
    color: inherit;
    font: inherit;
    text-align: left;
    background-color: var(--color-neutral-200);
    border-radius: 8px;
    box-shadow: none !important;
    padding: 12px 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
  }

  .price {
    font-weight: 500;
  }
  .days {
    line-height: 24px;
  }
  .price-block {
    max-width: 300px;
    margin-bottom: 16px;
    display: flex;
    justify-content: space-between;
  }
</style>
