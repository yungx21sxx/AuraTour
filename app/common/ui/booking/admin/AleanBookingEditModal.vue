<script setup lang="ts">
  import type { AleanBookingUpdatePaymentStatusDTO } from '#shared/types/dto/booking.dto';
  import { mdiClose } from '@mdi/js';
  import type { BookingItemWithListingAdminResponse } from '~/modules/Admin/Booking/types/response.types';
  import { apiFetch } from '~/common/api/client';

  const { booking } = defineProps<{
    booking: BookingItemWithListingAdminResponse;
  }>();

  interface AleanBookingUpdatePaymentStatusFormState {
    comment: string;
    transfer: boolean;
    transferComment: string;
    totalPrice: number;
    prepay: number;
    aleanPaymentInfo: {
      prepayDate: string;
      mainPaymentDate: string;
      paymentStatus: NonNullable<
        BookingItemWithListingAdminResponse['aleanPaymentInfo']
      >['paymentStatus'];
      mainPaymentAmount: number;
    };
  }

  const isOpen = defineModel<boolean>('isOpen');
  const emit = defineEmits<{
    (event: 'onSave'): void;
  }>();
  const { isMobile } = useDevice();

  const aleanPaymentStatusOptions = [
    { value: 'WAITING_PREPAYMENT', text: 'Ожидает предоплату' },
    { value: 'PREPAID_OR_WAITING_MAIN', text: 'Внесена предоплата' },
    { value: 'PAID_FULL', text: 'Полностью оплачено' },
    { value: 'CANCELLED', text: 'Отменено' },
  ];

  function formatDateForInput(date: Date | string | null | undefined): string {
    if (!date) return '';
    const d = new Date(date);
    return d.toISOString().split('T')[0] ?? '';
  }

  const formData = reactive<AleanBookingUpdatePaymentStatusFormState>({
    comment: booking.comment ?? '',
    transfer: booking.transfer,
    transferComment: booking.transferComment ?? '',
    totalPrice: booking.totalPrice,
    prepay: booking.prepay,
    aleanPaymentInfo: {
      prepayDate:
        formatDateForInput(booking.aleanPaymentInfo?.prepayDate) || formatDateForInput(new Date()),
      mainPaymentDate:
        formatDateForInput(booking.aleanPaymentInfo?.mainPaymentDate) ||
        formatDateForInput(new Date()),
      paymentStatus: booking.aleanPaymentInfo
        ? booking.aleanPaymentInfo.paymentStatus
        : 'WAITING_PREPAYMENT',
      mainPaymentAmount: booking.totalPrice - booking.prepay,
    },
  });

  const mainPaymentAmount = computed(() => formData.totalPrice - formData.prepay);

  const loading = ref(false);
  const error = ref(false);
  const form = ref();

  // Validation rules
  const rules = {
    required: (value: unknown) => !!value || 'Поле обязательно для заполнения',
    positiveNumber: (value: number) => {
      if (!value && value !== 0) return 'Поле обязательно для заполнения';
      return value >= 0 || 'Значение должно быть положительным';
    },
    prepayValidation: (value: number) => {
      if (!value && value !== 0) return 'Поле обязательно для заполнения';
      if (value < 0) return 'Предоплата не может быть отрицательной';
      if (value > formData.totalPrice) return 'Предоплата не может превышать общую стоимость';
      return true;
    },
    totalPriceValidation: (value: number) => {
      if (!value && value !== 0) return 'Поле обязательно для заполнения';
      if (value <= 0) return 'Общая стоимость должна быть больше 0';
      return true;
    },
    dateValidation: (value: string) => {
      if (!value) return true; // Optional field
      const date = new Date(value);
      return !isNaN(date.getTime()) || 'Неверный формат даты';
    },
    transferCommentValidation: (value: string) => {
      if (formData.transfer && !value)
        return 'Комментарий к трансферу обязателен при выборе трансфера';
      return true;
    },
  };

  const onSaveHandler = async () => {
    const { valid } = await form.value.validate();
    if (!valid) return;

    formData.aleanPaymentInfo.mainPaymentAmount = mainPaymentAmount.value;
    try {
      error.value = false;
      loading.value = true;
      await apiFetch(`/api/alean/send-voucher`, {
        method: 'POST',
        body: {
          bookingId: booking.id,
          comment: formData.comment,
          transfer: formData.transfer,
          transferComment: formData.transferComment,
          totalPrice: formData.totalPrice,
          prepay: formData.prepay,
          aleanPaymentInfo: {
            ...formData.aleanPaymentInfo,
            prepayDate: formData.aleanPaymentInfo.prepayDate
              ? new Date(formData.aleanPaymentInfo.prepayDate)
              : null,
            mainPaymentDate: formData.aleanPaymentInfo.mainPaymentDate
              ? new Date(formData.aleanPaymentInfo.mainPaymentDate)
              : null,
          },
        } as AleanBookingUpdatePaymentStatusDTO,
      });
      isOpen.value = false;
      emit('onSave');
    } catch (e) {
      console.log(e);
      error.value = true;
    } finally {
      loading.value = false;
    }
  };
</script>

<template>
  <v-dialog v-model="isOpen" max-width="600px" :fullscreen="isMobile">
    <v-card>
      <v-toolbar>
        <v-btn :icon="mdiClose" @click="isOpen = false" />
        <span class="text-h6"> Обновить бронирование </span>
      </v-toolbar>
      <v-card-text>
        <v-form ref="form" @submit.prevent="onSaveHandler">
          <v-select
            v-model="formData.aleanPaymentInfo.paymentStatus"
            label="Статус"
            :items="aleanPaymentStatusOptions"
            item-title="text"
            item-value="value"
            :rules="[rules.required]"
            required
          ></v-select>

          <v-alert type="info" class="mb-8"
            >После изменения статуса на "Внесена предоплата" или "Внесена полная оплата" гостям
            будет отправлено уведомление
          </v-alert>

          <v-text-field
            v-model.number="formData.totalPrice"
            type="number"
            label="Общая стоимость"
            :rules="[rules.totalPriceValidation]"
            required
          />

          <v-text-field
            v-model.number="formData.prepay"
            type="number"
            label="Предоплата"
            :rules="[rules.prepayValidation]"
            required
          />

          <v-text-field
            v-model="formData.aleanPaymentInfo.prepayDate"
            label="Дата внесения предоплаты"
            type="date"
            :rules="[rules.dateValidation]"
          />

          <p class="mb-8">
            Сумма основного платежа:
            <strong>{{ mainPaymentAmount.toLocaleString('ru-RU') }} руб.</strong>
          </p>

          <v-text-field
            v-model="formData.aleanPaymentInfo.mainPaymentDate"
            label="Дата основного платежа"
            type="date"
            :rules="[rules.dateValidation]"
          />

          <v-textarea v-model="formData.comment" label="Комментарий" rows="3"></v-textarea>

          <!-- Трансфер -->
          <v-checkbox v-model="formData.transfer" label="Требуется трансфер"></v-checkbox>

          <v-textarea
            v-if="formData.transfer"
            v-model="formData.transferComment"
            label="Комментарий к трансферу"
            :rules="[rules.transferCommentValidation]"
            rows="3"
          ></v-textarea>
        </v-form>
        <v-btn class="mt-4" block color="primary" :loading="loading" @click="onSaveHandler"
          >Сохранить
        </v-btn>
        <v-alert v-if="error" type="error" class="mt-4">Произошла ошибка </v-alert>
      </v-card-text>
    </v-card>
  </v-dialog>
</template>

<style scoped lang="scss"></style>
