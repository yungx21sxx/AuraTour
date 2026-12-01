<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
  import type { AleanBookingUpdatePaymentStatusDTO } from '#shared/types/dto/booking.dto';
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

  const aleanPaymentStatusOptions = [
    { label: 'Ожидает предоплату', value: 'WAITING_PREPAYMENT' },
    { label: 'Внесена предоплата', value: 'PREPAID_OR_WAITING_MAIN' },
    { label: 'Полностью оплачено', value: 'PAID_FULL' },
    { label: 'Отменено', value: 'CANCELLED' },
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

  function validate(form: typeof formData) {
    const errors: { name: string; message: string }[] = [];
    if (!(form.totalPrice > 0)) errors.push({ name: 'totalPrice', message: 'Укажите общую стоимость' });
    if (form.prepay < 0) {
      errors.push({ name: 'prepay', message: 'Значение не может быть отрицательным' });
    } else if (form.prepay > form.totalPrice) {
      errors.push({ name: 'prepay', message: 'Предоплата не может превышать общую стоимость' });
    }
    if (!form.aleanPaymentInfo.paymentStatus) {
      errors.push({ name: 'aleanPaymentInfo.paymentStatus', message: 'Обязательное поле' });
    }
    if (form.transfer && !form.transferComment.trim()) {
      errors.push({ name: 'transferComment', message: 'Обязательное поле' });
    }
    return errors;
  }

  const onSaveHandler = async () => {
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
  <AppModal v-model:open="isOpen" title="Обновить бронирование" modal-class="max-w-[600px]">
        <UForm :validate="validate" :state="formData" class="space-y-4" @submit="onSaveHandler">
          <UFormField name="aleanPaymentInfo.paymentStatus" label="Статус" required>
            <USelect
              v-model="formData.aleanPaymentInfo.paymentStatus"
              :items="aleanPaymentStatusOptions"
              value-key="value"
              label-key="label"
            />
          </UFormField>

          <UAlert
            color="info"
            variant="subtle"
            description='После изменения статуса на "Внесена предоплата" или "Внесена полная оплата" гостям будет отправлено уведомление'
          />

          <UFormField name="totalPrice" label="Общая стоимость" required>
            <UInput v-model.number="formData.totalPrice" type="number" />
          </UFormField>

          <UFormField name="prepay" label="Предоплата" required>
            <UInput v-model.number="formData.prepay" type="number" />
          </UFormField>

          <UFormField name="aleanPaymentInfo.prepayDate" label="Дата внесения предоплаты">
            <UInput v-model="formData.aleanPaymentInfo.prepayDate" type="date" />
          </UFormField>

          <p>
            Сумма основного платежа:
            <strong>{{ mainPaymentAmount.toLocaleString('ru-RU') }} руб.</strong>
          </p>

          <UFormField name="aleanPaymentInfo.mainPaymentDate" label="Дата основного платежа">
            <UInput v-model="formData.aleanPaymentInfo.mainPaymentDate" type="date" />
          </UFormField>

          <UFormField name="comment" label="Комментарий">
            <UTextarea v-model="formData.comment" :rows="3" />
          </UFormField>

          <UCheckbox v-model="formData.transfer" label="Требуется трансфер" />

          <UFormField
            v-if="formData.transfer"
            name="transferComment"
            label="Комментарий к трансферу"
            required
          >
            <UTextarea v-model="formData.transferComment" :rows="3" />
          </UFormField>

          <UButton block color="primary" type="submit" :loading="loading">Сохранить</UButton>
          <UAlert v-if="error" color="error" variant="subtle" description="Произошла ошибка" />
        </UForm>
  </AppModal>
</template>