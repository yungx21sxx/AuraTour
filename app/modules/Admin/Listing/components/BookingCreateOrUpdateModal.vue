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
          <v-alert v-if="isLandlordCreated" type="info" class="mb-4"
            >Добавляйте только подтвержденнные бронирования</v-alert
          >
          <div>
            <BtnPrimary
              block
              :prepend-icon="mdiMagnify"
              class="mb-4"
              @click="openUserSearchDialog"
              >{{ chosenUserId ? 'Обновить пользователя' : 'Найти пользователя' }}</BtnPrimary
            >
            <p class="mt-4 mb-4">
              Перед тем как вводить данные пользователя, попробуйте найти его в базе данных.
            </p>
          </div>
          <UserSearchDialog
            v-model:is-open="isUserSearchDialogOpen"
            @on-user-select="handleUserSelect"
          />
          <!-- Имя пользователя -->
          <v-text-field
            v-model="formData.userName"
            label="Имя"
            :rules="[rules.required, rules.minLength(2)]"
            required
          ></v-text-field>

          <!-- Фамилия пользователя -->
          <v-text-field v-model="formData.userSurname" label="Фамилия"></v-text-field>

          <!-- Телефон пользователя -->
          <v-text-field
            v-model="formData.userPhone"
            label="Телефон"
            :rules="[rules.required, rules.phone]"
            required
          ></v-text-field>

          <v-alert type="info" class="mb-4"
            >Можно ввести почту пользователя, чтобы выслать ему ваучер на бронирование.</v-alert
          >
          <v-text-field
            v-model="userEmail"
            label="Почта (необязательно)"
            type="email"
          ></v-text-field>

          <v-divider />
          <!-- Статус бронирования -->
          <v-select
            v-if="!isLandlordCreated"
            v-model="formData.status"
            label="Статус"
            :items="statusOptions"
            item-title="text"
            :rules="[rules.required]"
            required
          ></v-select>

          <!-- Даты заезда и выезда -->
          <v-select
            v-if="mainListingData.isHotelType"
            v-model="chosenRoomId"
            :items="
              listingSourceType === 'MANUAL'
                ? listing.rooms
                : aleanListing.RoomCategoryList.map((i) => ({ name: i.RoomCategoryName, id: i.id }))
            "
            item-title="name"
            item-value="id"
            label="Выберите номер"
            required
          ></v-select>
          <v-card class="dates mb-8" @click="datePickerModal = true">
            <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
            <span v-if="dateRange.start && dateRange.end"
              >{{ formatDate(dateRange.start) }} - {{ formatDate(dateRange.end) }}</span
            >
            <span v-else>Выберите даты проживания</span>
          </v-card>

          <DateRangePickModal v-model:range="dateRange" v-model:is-open="datePickerModal" />

          <!--						<p v-if="chosenUser" class="mb-4">Бонусов у пользователя: {{chosenUser.bonusPoints}}</p>-->
          <!--						<div v-if="calculatedPrices && chosenUser && chosenUser?.bonusPoints > 0">-->
          <!--							<v-switch-->
          <!--								v-model="bonusApplied"-->
          <!--								label="Списать бонусы"-->
          <!--								color="rgb(112, 89, 255)"-->
          <!--								hide-details-->
          <!--								block-->
          <!--							/>-->
          <!--						</div>-->

          <div v-if="calculatedPrices">
            <div class="price-block">
              <span class="days">Предоплата:</span>
              <div
                v-if="calculatedPrices && chosenUser && chosenUser.bonusPoints > 0 && bonusApplied"
                class="price"
              >
                <span>{{ calculatedPrices.prepayWithBonus.toLocaleString() }} руб.</span>
                <strike>{{ calculatedPrices.prepay.toLocaleString() }} руб.</strike>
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
                <strike>{{ calculatedPrices.totalPrice.toLocaleString() }} руб.</strike>
              </div>
              <span v-else class="price"
                >{{ calculatedPrices.totalPrice.toLocaleString() }} руб.</span
              >
            </div>
          </div>

          <!-- Количество взрослых и детей -->
          <v-text-field
            v-model.number="formData.adults"
            label="Количество взрослых"
            type="number"
            min="1"
            :rules="[rules.required, rules.minValue(1)]"
            required
          ></v-text-field>

          <v-text-field
            v-model.number="formData.childrens"
            label="Количество детей"
            type="number"
            min="0"
            :rules="[rules.nonNegative]"
          ></v-text-field>

          <!-- Комментарий -->
          <v-textarea v-model="formData.comment" label="Комментарий"></v-textarea>

          <!-- Трансфер -->
          <v-checkbox v-model="formData.transfer" label="Требуется трансфер"></v-checkbox>

          <v-textarea
            v-if="formData.transfer"
            v-model="formData.transferComment"
            label="Комментарий к трансферу"
          ></v-textarea>
        </v-form>
      </v-card-text>
      <div v-if="serverErrors.length > 0">
        <v-alert v-for="(error, index) in serverErrors" :key="index" type="error">
          {{ error }}
        </v-alert>
      </div>
      <v-card-actions>
        <v-spacer></v-spacer>
        <v-btn color="grey" @click="closeDialog">Отмена</v-btn>
        <v-btn :loading="pending" color="primary" :disabled="!isFormValid" @click="onSubmit">
          {{ bookingToUpdate ? 'Сохранить изменения' : 'Создать бронирование' }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script setup lang="ts">
  import { ref, watch } from 'vue';
  import { mdiCalendarMonthOutline, mdiClose, mdiMagnify } from '@mdi/js';
  import { formatDate } from '~/modules/Listing/utils/dates';
  import DateRangePickModal from '~/modules/Common/UI/DateRangePickModal.vue';
  import useListing from '~/modules/Listing/composables/useListing';
  import { calculatePrices } from '~/modules/Listing/utils/calculatePrices';
  import { PREPAY_PERCENT } from '~/modules/Listing/constans';
  import { formatDays } from '../../../../utils/utils';
  import UserSearchDialog from '~/modules/Admin/Listing/components/UserSearchDialog.vue';
  import type { ListingBookingUserResponse } from '~/modules/Admin/Listing/types/response.types';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';
  import type { BookingCreateDTO } from '~/modules/Listing/types/dto.types';
  import { ListingBookingApi } from '~/modules/Admin/Listing/api/listingBookingApi';
  import type { H3Error } from 'h3';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import { PriceUtils } from '#shared/utils/price.utils';

  const { mainListingData, listingSourceType, listing, aleanListing, getAleanAvailability } =
    useListing();
  const { isMobile } = useDevice();
  const authUser = useAuthUser();
  const isLandlordCreated = computed(
    () => authUser.value && ['LANDLORD', 'TOURIST'].includes(authUser.value.role),
  );

  const isUserSearchDialogOpen = ref(false);

  function openUserSearchDialog() {
    isUserSearchDialogOpen.value = true;
  }

  // Пропсы компонента
  const props = defineProps<{
    bookingToUpdate: any | null;
  }>();

  const isOpen = defineModel<boolean>('isOpen');
  const emit = defineEmits<{
    onSave: () => void;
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

  const chosenRoom = computed(() => {
    if (!chosenRoomId.value) return null;

    if (listingSourceType.value === 'MANUAL') {
      return listing.value.rooms.find((room) => room.id === chosenRoomId.value);
    } else {
      return (
        aleanListing.value.RoomCategoryList?.find((room) => room.id === chosenRoomId.value) || null
      );
    }
  });

  const bookingToUpdate = ref(props.bookingToUpdate);

  const calculatedPrices = computed(() => {
    const priceUtils = new PriceUtils();
    if (!dateRange.value.start || !dateRange.value.end) {
      return null;
    }

    // Получаем данные в зависимости от типа источника
    let pricePeriods, minPrice;

    if (listingSourceType.value === 'MANUAL') {
      pricePeriods = chosenRoom.value ? chosenRoom.value.pricePeriods : listing.value.pricePeriods;

      minPrice = chosenRoom.value ? chosenRoom.value.minPrice : listing.value.minPrice;
    }

    // Проверяем, редактируем ли бронь
    const isEditing = props.bookingToUpdate?.bonusApplied;

    if (isEditing) {
      // Используем соответствующий метод расчета в зависимости от типа источника
      let nightsCount;
      if (listingSourceType.value === 'MANUAL') {
        const result = priceUtils.calculateManualPrices(
          pricePeriods,
          minPrice,
          dateRange.value.start,
          dateRange.value.end,
        );
        nightsCount = result?.nightsCount || 0;
      }

      return {
        totalPrice: props.bookingToUpdate.totalPrice,
        prepay: props.bookingToUpdate.prepay,
        bonusApplied: props.bookingToUpdate.bonusApplied,
        bonusAppliedCount: props.bookingToUpdate.bonusAppliedCount,
        totalPriceWithBonus: props.bookingToUpdate.totalPriceWithBonus,
        nightsCount,
        prepayWithBonus: props.bookingToUpdate.prepayWithBonus,
      };
    }

    // Если создаём новую бронь, рассчитываем данные
    const withBonus = bonusApplied.value && chosenUser.value && chosenUser.value?.bonusPoints > 0;

    // Используем соответствующий метод расчета в зависимости от типа источника
    let totalPrice, nightsCount, dailyPrice;

    if (listingSourceType.value === 'MANUAL') {
      const result = priceUtils.calculateManualPrices(
        pricePeriods,
        minPrice,
        dateRange.value.start,
        dateRange.value.end,
      );

      if (result) {
        totalPrice = result.totalPrice;
        nightsCount = result.nightsCount;
        dailyPrice = result.dailyPrice;
      } else {
        return null;
      }
    } else {
      const result = priceUtils.calculateAleanPrices(
        pricePeriods,
        minPrice,
        dateRange.value.start,
        dateRange.value.end,
      );

      const roomCategoryId = chosenRoom.value?.id || null;

      if (result) {
        totalPrice = result.totalPrice;
        nightsCount = result.nightsCount;
        dailyPrice = result.dailyPrice;
      } else {
        return null;
      }
    }

    const prepay = parseInt((totalPrice * PREPAY_PERCENT).toFixed(0));

    const userBonusPoints = chosenUser.value?.bonusPoints || 0;
    const bonusAppliedCount = withBonus ? Math.min(userBonusPoints, totalPrice) : 0;

    const totalPriceWithBonus = totalPrice - bonusAppliedCount;
    const prepayWithBonus = parseInt((totalPriceWithBonus * PREPAY_PERCENT).toFixed(0));

    return {
      totalPrice,
      prepay,
      bonusApplied: withBonus,
      bonusAppliedCount,
      totalPriceWithBonus,
      prepayWithBonus,
      nightsCount,
      dailyPrice,
    };
  });

  const formData = ref({
    userName: '',
    userSurname: '',
    userPhone: '',
    status: 'PENDING',
    adults: 1,
    childrens: 0,
    comment: '',
    transfer: false,
    transferComment: '',
  });

  function handleUserSelect(user: ListingBookingUserResponse) {
    formData.value.userName = user.name;
    formData.value.userSurname = user.surname;
    formData.value.userPhone = user.phone;
    userEmail.value = user.email;
    chosenUserId.value = user.id;
    chosenUser.value = user;
  }

  // Опции статусов
  const statusOptions = [
    { value: 'PENDING', text: 'В ожидании' },
    { value: 'CONFIRMED', text: 'Подтверждено' },
    { value: 'CANCELLED', text: 'Отменено' },
    { value: 'COMPLETED', text: 'Завершено' },
  ];

  // Ссылка на форму для валидации
  const formRef = ref();
  const isFormValid = ref(false);

  // Правила валидации
  const rules = {
    required: (value: any) => !!value || 'Обязательное поле',
    minLength: (length: number) => (value: string) =>
      (value && value.length >= length) || `Минимум ${length} символа`,
    minValue: (min: number) => (value: number) => value >= min || `Минимальное значение ${min}`,
    nonNegative: (value: number) => value >= 0 || 'Значение не может быть отрицательным',
    positive: (value: number) => value > 0 || 'Значение должно быть положительным',
    validDate: (value: string) => !isNaN(Date.parse(value)) || 'Некорректная дата',
    afterDate: (date: string) => (value: string) =>
      new Date(value) > new Date(date) || 'Дата выезда должна быть позже даты заезда',
    phone: (value: string) => {
      const phoneRegex = /^\+?\d{10,15}$/;
      return phoneRegex.test(value) || 'Некорректный формат телефона';
    },
  };

  const userEmail = ref<string | null>(null);

  watch(
    () => props.bookingToUpdate,
    (newVal) => {
      bookingToUpdate.value = newVal;
      initializeForm();
    },
  );

  // Инициализация формы
  function initializeForm() {
    if (bookingToUpdate.value) {
      formData.value = {
        userName: bookingToUpdate.value.userName || '',
        userSurname: bookingToUpdate.value.userSurname || '',
        userPhone: bookingToUpdate.value.userPhone || '',

        status: bookingToUpdate.value.status || 'PENDING',
        adults: bookingToUpdate.value.adults || 1,
        childrens: bookingToUpdate.value.childrens || 0,
        comment: bookingToUpdate.value.comment || '',
        transfer: bookingToUpdate.value.transfer || false,
        transferComment: bookingToUpdate.value.transferComment || '',
      };

      userEmail.value = bookingToUpdate.value.userEmail || null;
      bonusApplied.value = props.bookingToUpdate.bonusApplied;
      dateRange.value.start = new Date(bookingToUpdate.value.checkIn) || null;
      dateRange.value.end = new Date(bookingToUpdate.value.checkOut) || null;

      // Устанавливаем ID номера в зависимости от типа источника данных
      if (listingSourceType.value === 'MANUAL') {
        chosenRoomId.value = bookingToUpdate.value.room ? bookingToUpdate.value.room.id : null;
      } else {
        // Для Alean используем RoomCategory
        chosenRoomId.value = bookingToUpdate.value.roomCategory
          ? bookingToUpdate.value.roomCategory.id
          : null;
      }

      chosenUserId.value = bookingToUpdate.value.user ? bookingToUpdate.value.user.id : null;
      chosenUser.value = bookingToUpdate.value.user;
    } else {
      // Если создание нового бронирования, очищаем форму
      formData.value = {
        userName: '',
        userSurname: '',
        userPhone: '',
        status: 'PENDING',
        adults: 1,
        childrens: 0,
        comment: '',
        transfer: false,
        transferComment: '',
      };
      userEmail.value = null;
      bonusApplied.value = false;
      dateRange.value.start = null;
      dateRange.value.end = null;
      chosenRoomId.value = null;
      chosenUserId.value = null;
      chosenUser.value = null;
    }
  }

  // Закрытие диалога
  function closeDialog() {
    isOpen.value = false;
  }

  const pending = ref(false);
  const serverErrors = ref([]);

  function formatDateToYMD(date) {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0'); // Месяцы с 0!
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  // Отправка формы
  async function onSubmit() {
    if (formRef.value) {
      const { valid } = await formRef.value.validate();
      if (!valid) {
        console.log('Form validation error');
        return;
      }
    } else {
      console.error('Form ref is not defined');
      return;
    }

    if (!dateRange.value.start && !dateRange.value.end && !calculatedPrices.value) {
      serverErrors.value = ['Не указаны даты.'];
      return;
    }
    try {
      const dto: BookingCreateDTO = {
        ...formData.value,
        checkIn: formatDateToYMD(dateRange.value.start),
        checkOut: formatDateToYMD(dateRange.value.end),
        userId: chosenUserId.value || null,
        bonusApplied: bonusApplied.value,
        bonusAppliedCount:
          bonusApplied.value && chosenUser.value ? chosenUser.value.bonusPoints : 0,
        nightsCount: calculatedPrices.value?.nightsCount,
        prepay: calculatedPrices.value?.prepay,
        prepayWithBonus: calculatedPrices.value?.prepayWithBonus,
        totalPrice: calculatedPrices.value?.totalPrice,
        totalPriceWithBonus: calculatedPrices.value?.totalPriceWithBonus,
        status: formData.value.status,
      };

      // Устанавливаем ID объекта и номера в зависимости от типа источника данных
      if (listingSourceType.value === 'MANUAL') {
        dto.listingId = listing.value.id;
        dto.roomId = chosenRoomId.value || null;
      } else {
        dto.listingId = aleanListing.value.id;
        dto.roomId = chosenRoomId.value || null;
      }

      if (userEmail.value && userEmail.value.trim() !== '') {
        dto.userEmail = userEmail.value;
      }
      pending.value = true;
      if (bookingToUpdate.value) {
        await ListingBookingApi.updateBooking(dto, bookingToUpdate.value.id);
      } else {
        await ListingBookingApi.createBooking(dto);
      }
      initializeForm();
      emit('onSave');
    } catch (error: H3Error) {
      serverErrors.value = [error.data.message];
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
