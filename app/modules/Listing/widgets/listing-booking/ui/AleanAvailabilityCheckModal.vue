<script lang="ts" setup>
  import {
    mdiAccountOutline,
    mdiCalendarMonthOutline,
    mdiCheckCircle,
    mdiClose,
    mdiCommentTextOutline,
    mdiShieldCheckOutline,
  } from '@mdi/js';
  import type { H3Error } from 'h3';
  import { storeToRefs } from 'pinia';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import useBooking from '~/modules/Booking/composables/useBooking';
  import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';
  import { useListingBookingStore } from '~/modules/Listing/entities/booking/model/useListingBookingStore';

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
  const listingBookingStore = useListingBookingStore();
  const { booking, bookingInfo } = storeToRefs(listingBookingStore);
  const bookingGuests = computed({
    get: () => ({
      adults: booking.value.adults,
      children: booking.value.children,
      childrenAges: booking.value.childrenAges,
    }),
    set: (guests) => {
      listingBookingStore.setGuests(guests);
    },
  });
  const dates = computed(() => ({
    checkIn: booking.value.checkIn,
    checkOut: booking.value.checkOut,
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
  const personalDataConsent = ref(false);

  const nameRules = [(v: string) => !!v || 'Введите имя'];
  const phoneRules = [(v: string) => !!v || 'Введите номер телефона'];
  const personalDataConsentRules = [(v: boolean) => v || 'Необходимо согласие на обработку данных'];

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
    const { checkIn, checkOut, adults, childrenAges } = bookingInfo.value;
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
      personalDataConsent.value = false;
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
    <v-card class="availability-modal">
      <v-toolbar class="availability-modal__toolbar">
        <v-btn :icon="mdiClose" @click="isOpen = false"></v-btn>
        <v-toolbar-title>Заявка на бронирование</v-toolbar-title>
      </v-toolbar>
      <v-window v-model="step">
        <v-window-item :value="1" style="overflow-y: scroll">
          <div class="availability-modal__body">
            <v-sheet rounded="xl" border class="section-card section-card--hero">
              <div class="section-head">
                <div class="section-icon section-icon--primary">
                  <v-icon :icon="mdiCalendarMonthOutline" size="22" />
                </div>
                <div>
                  <h3 class="section-title">Параметры поездки</h3>
                  <p class="section-subtitle">
                    Выберите даты проживания и состав гостей, чтобы отправить заявку менеджеру.
                  </p>
                </div>
              </div>

              <div class="availability-grid">
                <v-card
                  class="booking__input bg-md3-surfaceVariant"
                  color="surfaceVariant"
                  @click="listingBookingStore.openDatePicker()"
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
                <SetGuestSelector v-model:peaple-count="bookingGuests">
                  <template #activator="{ activatorProps, describedGroup }">
                    <v-card
                      class="booking__input bg-md3-surfaceVariant"
                      color="surfaceVariant"
                      v-bind="activatorProps"
                    >
                      <span class="label">Кол-во гостей</span>
                      <div class="booking__input-body">
                        <v-icon :icon="mdiAccountOutline"></v-icon>
                        <span>{{ describedGroup }}</span>
                      </div>
                    </v-card>
                  </template>
                </SetGuestSelector>
              </div>
            </v-sheet>

            <v-form ref="formRef" class="availability-form" @submit.prevent="handleFormSubmit">
              <v-sheet rounded="xl" border class="section-card">
                <div class="section-head">
                  <div class="section-icon section-icon--info">
                    <v-icon :icon="mdiAccountOutline" size="22" />
                  </div>
                  <div>
                    <h3 class="section-title">Контактные данные</h3>
                    <p class="section-subtitle">
                      Оставьте контакты, чтобы мы могли уточнить наличие и подтвердить бронь.
                    </p>
                  </div>
                </div>

                <div class="form-grid">
                  <v-text-field
                    v-model="submitFormData.userName"
                    label="Имя"
                    variant="outlined"
                    rounded="xl"
                    density="comfortable"
                    :rules="nameRules"
                    required
                  />
                  <PhoneInput
                    v-model="submitFormData.userPhone"
                    label="Телефон"
                    variant="outlined"
                    rounded="xl"
                    density="comfortable"
                    :rules="phoneRules"
                    required
                  />
                </div>
              </v-sheet>

              <v-sheet rounded="xl" border class="section-card">
                <div class="section-head">
                  <div class="section-icon section-icon--neutral">
                    <v-icon :icon="mdiCommentTextOutline" size="22" />
                  </div>
                  <div>
                    <h3 class="section-title">Комментарий к заявке</h3>
                    <p class="section-subtitle">
                      Укажите пожелания по размещению, времени заезда или другую важную информацию.
                    </p>
                  </div>
                </div>

                <v-textarea
                  v-model="submitFormData.comment"
                  label="Комментарий"
                  variant="outlined"
                  rounded="xl"
                  rows="4"
                  auto-grow
                  placeholder="Например: нужен ранний заезд, важен вид из окна, едем с детьми"
                />
              </v-sheet>

              <v-sheet rounded="xl" border class="section-card">
                <div class="section-head">
                  <div class="section-icon section-icon--success">
                    <v-icon :icon="mdiShieldCheckOutline" size="22" />
                  </div>
                  <div>
                    <h3 class="section-title">Подтверждение</h3>
                    <p class="section-subtitle">
                      Перед отправкой подтвердите согласие на обработку персональных данных.
                    </p>
                  </div>
                </div>

                <v-checkbox
                  v-model="personalDataConsent"
                  :rules="personalDataConsentRules"
                  color="primary"
                  hide-details="auto"
                  class="mb-2"
                >
                  <template #label>
                    <span class="text-sm text-md3-onSurfaceVariant">
                      Я соглашаюсь с
                      <NuxtLink to="/obrabotka-personalnyh-dannyh" class="ml-1">
                        обработкой персональных данных
                      </NuxtLink>
                    </span>
                  </template>
                </v-checkbox>

                <v-alert
                  v-if="dateError"
                  type="error"
                  variant="tonal"
                  rounded="xl"
                  class="mb-4"
                  text="Выберите даты заезда и выезда"
                />
                <v-alert
                  v-if="submitError"
                  type="error"
                  variant="tonal"
                  rounded="xl"
                  class="mb-4"
                  :text="serverErrors[0] || 'Заявка не отправлена, возникла ошибка'"
                />
                <v-btn
                  type="submit"
                  block
                  color="primary"
                  rounded="xl"
                  size="large"
                  :loading="pending"
                >
                  Отправить заявку
                </v-btn>
              </v-sheet>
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
  .availability-modal {
    background: linear-gradient(180deg, rgba(248, 250, 252, 0.96), rgba(255, 255, 255, 1));
  }

  .availability-modal__toolbar {
    background: transparent;
  }

  .availability-modal__body {
    padding: 20px;
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .availability-form {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .section-card {
    padding: 20px;
    background: rgb(var(--v-theme-surface));
    border-color: rgba(148, 163, 184, 0.18) !important;
    box-shadow: 0 18px 42px rgba(15, 23, 42, 0.06);
  }

  .section-card--hero {
    background: linear-gradient(180deg, rgba(248, 250, 252, 0.95), rgba(255, 255, 255, 1));
  }

  .section-head {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    margin-bottom: 18px;
  }

  .section-icon {
    width: 44px;
    height: 44px;
    border-radius: 16px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .section-icon--primary {
    background: rgba(59, 130, 246, 0.12);
    color: rgb(var(--v-theme-primary));
  }

  .section-icon--info {
    background: rgba(14, 165, 233, 0.12);
    color: rgb(var(--v-theme-info));
  }

  .section-icon--neutral {
    background: rgba(100, 116, 139, 0.12);
    color: rgb(var(--v-theme-onSurface));
  }

  .section-icon--success {
    background: rgba(16, 185, 129, 0.12);
    color: rgb(var(--v-theme-success));
  }

  .section-title {
    margin: 0 0 4px;
    font-size: 20px;
    line-height: 28px;
    font-weight: 600;
    color: rgb(var(--v-theme-onSurface));
  }

  .section-subtitle {
    margin: 0;
    font-size: 14px;
    line-height: 22px;
    color: rgb(var(--v-theme-onSurfaceVariant));
  }

  .availability-grid,
  .form-grid {
    display: grid;
    gap: 16px;
  }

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

  @media screen and (min-width: 760px) {
    .availability-grid,
    .form-grid {
      grid-template-columns: 1fr 1fr;
    }
  }

  @media screen and (max-width: 760px) {
    .availability-modal__body {
      padding: 16px;
    }

    .section-card {
      padding: 16px;
    }

    .section-head {
      gap: 12px;
      margin-bottom: 16px;
    }

    .section-title {
      font-size: 18px;
      line-height: 26px;
    }
  }
</style>
