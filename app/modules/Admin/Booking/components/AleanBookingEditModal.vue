<script setup lang="ts">

   import type {BookingItemWithListingAdminResponse} from "~/modules/Admin/Booking/types/response.types";
   import {mdiClose} from "@mdi/js";

   const {booking} = defineProps<{
      booking: BookingItemWithListingAdminResponse
   }>();

   const isOpen = defineModel<boolean>('isOpen');
   const emit = defineEmits<{
      onSave: () => void
   }>();
   const {isMobile} = useDevice();
   const statusOptions = [
      { value: 'PENDING', text: 'В ожидании' },
      { value: 'CONFIRMED', text: 'Подтверждено' },
      { value: 'CANCELLED', text: 'Отменено' },
      { value: 'COMPLETED', text: 'Завершено' },
   ];

   const formData = reactive({
      status: booking.status,
      comment: booking.comment,
      transfer: booking.transfer,
      transferComment: booking.transferComment
   });

   const loading = ref(false);
   const error = ref(false)

   const onSaveHandler = async () => {
      try {
         error.value = false;
         loading.value = true;
         await $fetch(`/api/alean/send-voucher`, {
            method: "POST",
            body: {
               bookingId: booking.id,
               status: formData.status,
               comment: formData.comment,
               transfer: formData.transfer,
               transferComment: formData.transferComment
            }
         })
         isOpen.value = false;
         emit('onSave');
      } catch (e) {
         console.log(e)
         error.value = true
      } finally {
         loading.value = false;
      }

   }

</script>

<template>

   <v-dialog v-model="isOpen" max-width="600px" :fullscreen="isMobile">
      <v-card>
         <v-toolbar>
            <v-btn  @click="isOpen = false" :icon="mdiClose"/>
            <span class="text-h6">
		          Обновить бронирование
		        </span>
         </v-toolbar>
         <v-card-text>
            <v-form @submit.prevent="onSaveHandler">
               <v-select
                   label="Статус"
                   v-model="formData.status"
                   :items="statusOptions"
                   item-title="text"
                   required
               ></v-select>
               <v-alert type="info" class="mb-4">После изменения статуса на "Подтверждено" будет отправлен ваучер пользователю</v-alert>
               <v-textarea
                   label="Комментарий"
                   v-model="formData.comment"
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
               ></v-textarea>
            </v-form>
            <v-btn @click="onSaveHandler" class="mt-4" block color="primary" :loading="loading">Сохранить</v-btn>
            <v-alert v-if="error" type="error" class="mt-4">Произошла ошибка</v-alert>
         </v-card-text>
      </v-card>
   </v-dialog>

</template>

<style scoped lang="scss">

</style>