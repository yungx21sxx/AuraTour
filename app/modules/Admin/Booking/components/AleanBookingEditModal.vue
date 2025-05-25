<script setup lang="ts">
import type { BookingItemWithListingAdminResponse } from "~/modules/Admin/Booking/types/response.types";
import { mdiClose } from "@mdi/js";
import type {
   AleanBookingUpdatePaymentStatusDTO,
   AleanBookingUpdatePaymentStatusFormData,
} from "#shared/types/dto/booking.dto";

const { booking } = defineProps<{
   booking: BookingItemWithListingAdminResponse;
}>();

const isOpen = defineModel<boolean>("isOpen");
const emit = defineEmits<{
   onSave: () => void;
}>();
const { isMobile } = useDevice();

const aleanPaymentStatusOptions = [
   { value: "WAITING_PREPAYMENT", text: "Ожидает предоплату" },
   { value: "PREPAID_OR_WAITING_MAIN", text: "Внесена предоплата" },
   { value: "PAID_FULL", text: "Полностью оплачено" },
   { value: "CANCELLED", text: "Отменено" },
];

function formatDateForInput(date: Date | string | null | undefined): string {
   if (!date) return "";
   const d = new Date(date);
   return d.toISOString().split("T")[0];
}


const formData = reactive<AleanBookingUpdatePaymentStatusFormData>({
   comment: booking.comment,
   transfer: booking.transfer,
   transferComment: booking.transferComment,
   totalPrice: booking.totalPrice,
   prepay: booking.prepay,
   aleanPaymentInfo: {
      prepayDate: formatDateForInput(booking.aleanPaymentInfo?.prepayDate) || formatDateForInput(new Date()),
      mainPaymentDate: formatDateForInput(booking.aleanPaymentInfo?.mainPaymentDate) || formatDateForInput(new Date()),
      paymentStatus: booking.aleanPaymentInfo ? booking.aleanPaymentInfo.paymentStatus : "WAITING_PREPAYMENT",
      mainPaymentAmount: booking.totalPrice - booking.prepay,
   },
});

console.log(formData)

const mainPaymentAmount = computed(() => formData.totalPrice - formData.prepay);

const loading = ref(false);
const error = ref(false);
const form = ref();

// Validation rules
const rules = {
   required: (value: any) => !!value || "Поле обязательно для заполнения",
   positiveNumber: (value: number) => {
      if (!value && value !== 0) return "Поле обязательно для заполнения";
      return value >= 0 || "Значение должно быть положительным";
   },
   prepayValidation: (value: number) => {
      if (!value && value !== 0) return "Поле обязательно для заполнения";
      if (value < 0) return "Предоплата не может быть отрицательной";
      if (value > formData.totalPrice)
         return "Предоплата не может превышать общую стоимость";
      return true;
   },
   totalPriceValidation: (value: number) => {
      if (!value && value !== 0) return "Поле обязательно для заполнения";
      if (value <= 0) return "Общая стоимость должна быть больше 0";
      return true;
   },
   dateValidation: (value: string) => {
      if (!value) return true; // Optional field
      const date = new Date(value);
      return !isNaN(date.getTime()) || "Неверный формат даты";
   },
   transferCommentValidation: (value: string) => {
      if (formData.transfer && !value) return "Комментарий к трансферу обязателен при выборе трансфера";
      return true;
   }
};

const onSaveHandler = async () => {
   const { valid } = await form.value.validate();
   if (!valid) return;

   formData.aleanPaymentInfo.mainPaymentAmount = mainPaymentAmount.value;
   try {
      error.value = false;
      loading.value = true;
      await $fetch(`/api/alean/send-voucher`, {
         method: "POST",
         body: {
            bookingId: booking.id,
            ...formData,
         } as AleanBookingUpdatePaymentStatusDTO,
      });
      isOpen.value = false;
      emit("onSave");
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
            <v-btn @click="isOpen = false" :icon="mdiClose" />
            <span class="text-h6"> Обновить бронирование </span>
         </v-toolbar>
         <v-card-text>
            <v-form ref="form" @submit.prevent="onSaveHandler">
               <v-select
                   label="Статус"
                   v-model="formData.aleanPaymentInfo.paymentStatus"
                   :items="aleanPaymentStatusOptions"
                   item-title="text"
                   item-value="value"
                   :rules="[rules.required]"
                   required
               ></v-select>

               <v-alert type="info" class="mb-8"
               >После изменения статуса на "Внесена предоплата" или
                  "Внесена полная оплата" гостям будет отправлено
                  уведомление
               </v-alert>

               <v-text-field
                   type="number"
                   v-model.number="formData.totalPrice"
                   label="Общая стоимость"
                   :rules="[rules.totalPriceValidation]"
                   required
               />

               <v-text-field
                   type="number"
                   v-model.number="formData.prepay"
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
                  <strong
                  >{{
                        mainPaymentAmount.toLocaleString("ru-RU")
                     }}
                     руб.</strong
                  >
               </p>

               <v-text-field
                   v-model="formData.aleanPaymentInfo.mainPaymentDate"
                   label="Дата основного платежа"
                   type="date"
                   :rules="[rules.dateValidation]"
               />

               <v-textarea
                   label="Комментарий"
                   v-model="formData.comment"
                   rows="3"
               ></v-textarea>

               <!-- Трансфер -->
               <v-checkbox
                   label="Требуется трансфер"
                   v-model="formData.transfer"
               ></v-checkbox>

               <v-textarea
                   label="Комментарий к трансферу"
                   v-model="formData.transferComment"
                   v-if="formData.transfer"
                   :rules="[rules.transferCommentValidation]"
                   rows="3"
               ></v-textarea>
            </v-form>
            <v-btn
                @click="onSaveHandler"
                class="mt-4"
                block
                color="primary"
                :loading="loading"
            >Сохранить
            </v-btn>
            <v-alert v-if="error" type="error" class="mt-4"
            >Произошла ошибка
            </v-alert>
         </v-card-text>
      </v-card>
   </v-dialog>
</template>

<style scoped lang="scss"></style>
