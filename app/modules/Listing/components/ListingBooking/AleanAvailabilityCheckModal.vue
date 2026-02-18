<script lang="ts" setup>
  import { mdiCalendarMonthOutline, mdiCheckCircle, mdiClose } from '@mdi/js';
  import type { H3Error } from 'h3';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import useBooking from '~/modules/Booking/composables/useBooking';
  import SetGuestSelector from '~/modules/Common/Booking/SetGuestSelector.vue';
  import useListing from '~/modules/Listing/composables/useListing';
  import useListingBooking from '~/modules/Listing/composables/useListingBooking';

  function formatDateToYMD(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0'); // Месяцы с 0!
    const day = `${date.getDate()}`.padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  interface SubmitCreateDTO {
    userName: string;
    userPhone: string;
    listingId: number;
    checkIn: string;
    checkOut: string;
    adults: number;
    childrenAges: number[];
    comment: string;
  }

  const isOpen = defineModel<boolean>();
  const authUser = useAuthUser();
  const { dateModal, listingBookingInfo, openSetDateModal, peopleCount } = useListingBooking();
  const dates = computed(() => ({
    checkIn: dateModal.value.checkIn,
    checkOut: dateModal.value.checkOut,
  }));
  const { beautifyDate } = useBooking();
  const step = ref(1);
  const { isMobileOrTablet } = useDevice();

  const submitFormData = ref({
    userName: authUser.value?.name || '',
    userPhone: authUser.value?.phone || '',
    comment: '',
  });
  const formRef = ref();
  const pending = ref(false);
  const submitError = ref(false);
  const dateError = ref(false);
  const serverErrors = ref<string[]>([]);

  const nameRules = [(v: string) => !!v || 'Введите имя'];
  const phoneRules = [(v: string) => !!v || 'Введите номер телефона'];

  const goBack = (): void => {
    isOpen.value = false;
    setTimeout(() => (step.value = 1), 150);
  };

  async function handleFormSubmit(): Promise<void> {
    submitError.value = false;
    serverErrors.value = [];
    dateError.value = false;

    if (formRef.value) {
      const { valid } = await formRef.value.validate();
      if (!valid) return;
    } else {
      return;
    }

    const { aleanListing } = useListing();
    const { checkIn, checkOut, adults, childrenAges } = listingBookingInfo.value;
    if (!checkIn || !checkOut) {
      dateError.value = true;
      return;
    }

    const dto: SubmitCreateDTO = {
      listingId: aleanListing.value?.id as number,
      userName: submitFormData.value.userName,
      userPhone: submitFormData.value.userPhone,
      checkIn: formatDateToYMD(checkIn),
      checkOut: formatDateToYMD(checkOut),
      adults,
      childrenAges,
      comment: submitFormData.value.comment,
    };
    console.log(dto);
    try {
      pending.value = true;
      await $fetch('/api/alean/availability-submit', {
        method: 'POST',
        body: dto,
      });
      step.value = 2;
      submitFormData.value = {
        userName: authUser.value?.name || '',
        userPhone: authUser.value?.phone || '',
        comment: '',
      };
    } catch (error: unknown) {
      submitError.value = true;
      const apiError = error as H3Error;
      let messageText: string | undefined;
      if (apiError && typeof apiError === 'object' && 'data' in apiError) {
        const data = (apiError as { data?: unknown }).data;
        if (data && typeof data === 'object' && 'message' in data) {
          const msg = (data as { message?: string }).message;
          if (typeof msg === 'string') messageText = msg;
        }
      }
      if (messageText) {
        serverErrors.value = [messageText];
      } else {
        serverErrors.value = ['Не удалось отправить заявку'];
      }
    } finally {
      pending.value = false;
    }
  }

  watch(
    () => [dates.value.checkIn, dates.value.checkOut],
    ([checkIn, checkOut]) => {
      if (checkIn && checkOut) {
        dateError.value = false;
      }
    },
  );
</script>

<template>
  <v-dialog v-model="isOpen" width="750px" :fullscreen="isMobileOrTablet" scrollable>
    <v-card>
      <v-toolbar>
        <v-btn :icon="mdiClose" @click="isOpen = false"></v-btn>
        <v-toolbar-title>Заявка на бронирование</v-toolbar-title>
      </v-toolbar>
      <v-window v-model="step">
        <v-window-item :value="1" style="overflow-y: scroll">
          <div class="p-4" style="overflow-y: scroll">
            <h3 class="mb-4 text-xl font-semibold">Информация о бронирование</h3>
            <div class="flex gap-4 md:flex-row flex-col">
              <v-card
                class="booking__input bg-md3-surfaceVariant"
                color="surfaceVariant"
                @click="openSetDateModal"
              >
                <span class="label">Даты проживания</span>
                <div class="booking__input-body">
                  <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
                  <span v-if="!dates.checkIn">Дата</span>
                  <span v-else
                    >{{ beautifyDate(dates.checkIn) }} - {{ beautifyDate(dates.checkOut) }}</span
                  >
                </div>
              </v-card>
              <SetGuestSelector v-model:peaple-count="peopleCount" variant="listing" />
            </div>
            <v-form ref="formRef" class="mt-4" @submit.prevent="handleFormSubmit">
              <v-text-field
                v-model="submitFormData.userName"
                label="Имя"
                variant="outlined"
                :rules="nameRules"
                required
              />
              <PhoneInput
                v-model="submitFormData.userPhone"
                label="Телефон"
                variant="outlined"
                :rules="phoneRules"
                required
              />

              <v-textarea
                v-model="submitFormData.comment"
                label="Комментарий"
                variant="outlined"
                rows="3"
                auto-grow
              />
              <v-alert
                v-if="dateError"
                type="error"
                class="mb-4"
                text="Выберите даты заезда и выезда"
              />
              <v-alert
                v-if="submitError"
                type="error"
                class="mb-4"
                text="Заявка не отправлена, возникла ошибка"
              />
              <v-btn type="submit" block color="primary" :loading="pending">Отправить</v-btn>
            </v-form>
          </div>
        </v-window-item>
        <v-window-item :value="2">
          <v-sheet
            max-width="600"
            rounded="lg"
            width="100%"
            style="padding: 16px; text-align: center; margin: 0 auto"
          >
            <v-icon class="mb-5" color="success" :icon="mdiCheckCircle" size="112"></v-icon>
            <h2 class="text-h5 mb-4">Заявка успешно отправлена</h2>
            <p class="mb-6 text-medium-emphasis text-body-2">
              Дождитесь пока вам перезвонит владелец жилья, чтобы уточнить данные.
            </p>
            <v-btn @click="goBack">Вернуться назад</v-btn>
          </v-sheet>
        </v-window-item>
      </v-window>
    </v-card>
  </v-dialog>
</template>

<style lang="scss" scoped>
  .booking__input {
    width: 100%;
    @apply bg-md3-surfaceVariant;
    border-radius: 8px;
    box-shadow: none !important;
    padding: 1px 12px 8px 12px;
    @apply text-md3-onSurface;

    .label {
      font-size: 12px;
    }

    &-body {
      display: flex;
      font-size: 14px;
      gap: 8px;
      //margin-top: 4px;
    }
  }
</style>
