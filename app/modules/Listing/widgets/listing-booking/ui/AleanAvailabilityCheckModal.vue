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
  import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';
  import useBooking from '~/modules/Booking/composables/useBooking';
  import { useListingBookingStore } from '~/modules/Listing/entities/booking/model/useListingBookingStore';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';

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
    <div
      class="flex max-h-full min-h-0 flex-col overflow-hidden bg-white text-slate-900"
      :class="isMobileOrTablet ? 'h-full' : 'rounded-3xl'"
    >
      <v-toolbar class="shrink-0 !bg-white px-2">
        <v-toolbar-title>
          <h2 class="m-0 whitespace-normal text-lg font-semibold leading-tight">
            Заявка на бронирование
          </h2>
        </v-toolbar-title>
        <v-btn :icon="mdiClose" aria-label="Закрыть" @click="isOpen = false" />
      </v-toolbar>
      <v-window v-model="step" class="min-h-0 flex-1 !overflow-y-auto">
        <v-window-item :value="1">
          <div
            class="flex flex-col gap-8 p-4 sm:p-6 [&_.v-input__details]:min-h-3 [&_.v-input__details]:pt-1"
          >
            <section>
              <div class="mb-4 flex items-start gap-3">
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
                >
                  <v-icon :icon="mdiCalendarMonthOutline" size="22" />
                </div>
                <div>
                  <h3 class="m-0 text-lg font-semibold leading-6">Параметры поездки</h3>
                  <p class="mb-0 mt-1 text-sm leading-6 text-slate-500">
                    Выберите даты проживания и состав гостей, чтобы отправить заявку менеджеру.
                  </p>
                </div>
              </div>

              <div class="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  class="w-full min-w-0 cursor-pointer rounded-xl border-0 bg-md3-surface px-4 py-3 text-left text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-md3-primary"
                  @click="listingBookingStore.openDatePicker()"
                >
                  <span class="block text-xs text-slate-500">Даты проживания</span>
                  <span class="mt-1 flex items-center gap-2 text-sm">
                    <v-icon :icon="mdiCalendarMonthOutline" size="20" class="text-md3-primary" />
                    <span v-if="!dates.checkIn">Дата</span>
                    <span v-else
                      >{{ beautifyDate(dates.checkIn) }} - {{ beautifyDate(dates.checkOut) }}</span
                    >
                  </span>
                </button>
                <SetGuestSelector v-model:peaple-count="bookingGuests">
                  <template #activator="{ activatorProps, describedGroup }">
                    <button
                      type="button"
                      class="w-full min-w-0 cursor-pointer rounded-xl border-0 bg-md3-surface px-4 py-3 text-left text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-md3-primary"
                      v-bind="activatorProps"
                    >
                      <span class="block text-xs text-slate-500">Кол-во гостей</span>
                      <span class="mt-1 flex items-center gap-2 text-sm">
                        <v-icon :icon="mdiAccountOutline" size="20" class="text-md3-primary" />
                        <span>{{ describedGroup }}</span>
                      </span>
                    </button>
                  </template>
                </SetGuestSelector>
              </div>
            </section>

            <v-form ref="formRef" class="flex flex-col gap-8" @submit.prevent="handleFormSubmit">
              <section>
                <div class="mb-4 flex items-start gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
                  >
                    <v-icon :icon="mdiAccountOutline" size="22" />
                  </div>
                  <div>
                    <h3 class="m-0 text-lg font-semibold leading-6">Контактные данные</h3>
                    <p class="mb-0 mt-1 text-sm leading-6 text-slate-500">
                      Оставьте контакты, чтобы мы могли уточнить наличие и подтвердить бронь.
                    </p>
                  </div>
                </div>

                <div class="grid gap-0 sm:gap-3 sm:grid-cols-2">
                  <v-text-field
                    v-model="submitFormData.userName"
                    label="Имя"
                    variant="solo"
                    flat
                    rounded="xl"
                    density="comfortable"
                    :rules="nameRules"
                    required
                  />
                  <PhoneInput
                    v-model="submitFormData.userPhone"
                    label="Телефон"
                    variant="solo"
                    flat
                    rounded="xl"
                    density="comfortable"
                    :rules="phoneRules"
                    required
                  />
                </div>
              </section>

              <section>
                <div class="mb-4 flex items-start gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
                  >
                    <v-icon :icon="mdiCommentTextOutline" size="22" />
                  </div>
                  <div>
                    <h3 class="m-0 text-lg font-semibold leading-6">Комментарий к заявке</h3>
                    <p class="mb-0 mt-1 text-sm leading-6 text-slate-500">
                      Укажите пожелания по размещению, времени заезда или другую важную информацию.
                    </p>
                  </div>
                </div>

                <v-textarea
                  v-model="submitFormData.comment"
                  label="Комментарий"
                  variant="solo"
                  flat
                  rounded="xl"
                  rows="4"
                  auto-grow
                  placeholder="Например: нужен ранний заезд, важен вид из окна, едем с детьми"
                />
              </section>

              <section>
                <div class="mb-4 flex items-start gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer"
                  >
                    <v-icon :icon="mdiShieldCheckOutline" size="22" />
                  </div>
                  <div>
                    <h3 class="m-0 text-lg font-semibold leading-6">Подтверждение</h3>
                    <p class="mb-0 mt-1 text-sm leading-6 text-slate-500">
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
              </section>
            </v-form>
          </div>
        </v-window-item>
        <v-window-item :value="2">
          <div class="mx-auto w-full max-w-[600px] box-border px-6 py-10 text-center">
            <v-icon class="mb-5" color="success" :icon="mdiCheckCircle" size="112"></v-icon>
            <h2 class="mb-4 text-2xl font-semibold">Заявка успешно отправлена</h2>
            <p class="mb-6 text-sm leading-6 text-slate-500">
              Дождитесь пока вам перезвонит владелец жилья, чтобы уточнить данные.
            </p>
            <v-btn @click="goBack">Вернуться назад</v-btn>
          </div>
        </v-window-item>
      </v-window>
    </div>
  </v-dialog>
</template>
