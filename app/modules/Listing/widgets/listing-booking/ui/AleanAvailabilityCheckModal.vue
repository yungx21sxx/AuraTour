<script lang="ts" setup>
  import AppModal from '~/common/ui/base/AppModal.vue';
      import { storeToRefs } from 'pinia';
  import { apiFetch, readApiErrorMessages } from '~/common/api/client';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';
  import useBooking from '~/modules/Booking/composables/useBooking';
  import { formatLocalDate } from '#shared/booking/stayQuery';
  import { useListingBookingStore } from '~/modules/Listing/entities/booking/model/useListingBookingStore';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import { useListingPageContext } from '~/modules/Listing/features/listing-session';

  const { openDatePicker } = useListingPageContext();
  const { aleanListing } = useListing();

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

  function validate(form: { userName: string; userPhone: string; consent: boolean }) {
    const errors: { name: string; message: string }[] = [];
    if (!form.userName.trim()) errors.push({ name: 'userName', message: 'Введите имя' });
    if (!/^\+?\d{10,15}$/.test(form.userPhone)) {
      errors.push({ name: 'userPhone', message: 'Введите номер телефона' });
    }
    if (!form.consent) {
      errors.push({ name: 'consent', message: 'Необходимо согласие на обработку данных' });
    }
    return errors;
  }

  const submitFormData = ref({
    userName: authUser.value?.name || '',
    userPhone: authUser.value?.phone || '',
    comment: '',
    consent: false,
  });
  const pending = ref(false);
  const submitError = ref(false);
  const dateError = ref(false);
  const serverErrors = ref<string[]>([]);

  const goBack = (): void => {
    isOpen.value = false;
  };

  async function handleFormSubmit(): Promise<void> {
    submitError.value = false;
    serverErrors.value = [];

    const { checkIn, checkOut, adults, childrenAges } = bookingInfo.value;
    if (!checkIn || !checkOut || !aleanListing.value?.id) {
      dateError.value = !checkIn || !checkOut;
      submitError.value = !aleanListing.value?.id;
      return;
    }

    const dto: SubmitCreateDTO = {
      listingId: aleanListing.value.id,
      userName: submitFormData.value.userName.trim(),
      userPhone: submitFormData.value.userPhone,
      checkIn: formatLocalDate(checkIn),
      checkOut: formatLocalDate(checkOut),
      adults,
      childrenAges,
      comment: submitFormData.value.comment,
    };

    try {
      pending.value = true;
      await apiFetch('/api/alean/availability-submit', {
        method: 'POST',
        body: dto,
      });
      step.value = 2;
      submitFormData.value = {
        userName: authUser.value?.name || '',
        userPhone: authUser.value?.phone || '',
        comment: '',
        consent: false,
      };
    } catch (error: unknown) {
      submitError.value = true;
      serverErrors.value = readApiErrorMessages(error, 'Не удалось отправить заявку');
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

  watch(isOpen, (open) => {
    if (!open) {
      step.value = 1;
    }
  });
</script>

<template>
  <AppModal
    v-model:open="isOpen"
    title="Заявка на бронирование"
    :mode="isMobileOrTablet ? 'drawer' : 'modal'"
    modal-class="max-w-[760px]"
  >
        <div v-if="step === 1">
          <div class="flex flex-col gap-8 p-4 sm:p-6">
            <section>
              <div class="mb-4 flex items-start gap-3">
                <div
                  class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-800"
                >
                  <UIcon name="i-lucide-calendar" class="size-[22px]" />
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
                  class="w-full min-w-0 cursor-pointer rounded-xl border-0 bg-neutral-50 px-4 py-3 text-left text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-700"
                  @click="openDatePicker()"
                >
                  <span class="block text-xs text-slate-500">Даты проживания</span>
                  <span class="mt-1 flex items-center gap-2 text-sm">
                    <UIcon name="i-lucide-calendar" class="size-5 text-primary-700" />
                    <span v-if="!dates.checkIn">Дата</span>
                    <span v-else>
                      {{ beautifyDate(dates.checkIn) }} - {{ beautifyDate(dates.checkOut) }}
                    </span>
                  </span>
                </button>
                <SetGuestSelector v-model:peaple-count="bookingGuests">
                  <template #activator="{ activatorProps, describedGroup }">
                    <button
                      type="button"
                      class="w-full min-w-0 cursor-pointer rounded-xl border-0 bg-neutral-50 px-4 py-3 text-left text-slate-900 transition-colors hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-700"
                      v-bind="activatorProps"
                    >
                      <span class="block text-xs text-slate-500">Кол-во гостей</span>
                      <span class="mt-1 flex items-center gap-2 text-sm">
                        <UIcon name="i-lucide-user" class="size-5 text-primary-700" />
                        <span>{{ describedGroup }}</span>
                      </span>
                    </button>
                  </template>
                </SetGuestSelector>
              </div>
            </section>

            <UForm
              :validate="validate"
              :state="submitFormData"
              class="flex flex-col gap-8"
              @submit="handleFormSubmit"
            >
              <section>
                <div class="mb-4 flex items-start gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-800"
                  >
                    <UIcon name="i-lucide-user" class="size-[22px]" />
                  </div>
                  <div>
                    <h3 class="m-0 text-lg font-semibold leading-6">Контактные данные</h3>
                    <p class="mb-0 mt-1 text-sm leading-6 text-slate-500">
                      Оставьте контакты, чтобы мы могли уточнить наличие и подтвердить бронь.
                    </p>
                  </div>
                </div>

                <div class="grid gap-3 sm:grid-cols-2">
                  <UFormField name="userName" label="Имя" class="w-full" required>
                    <UInput v-model="submitFormData.userName" class="w-full" />
                  </UFormField>
                  <PhoneInput v-model="submitFormData.userPhone" name="userPhone" />
                </div>
              </section>

              <section>
                <div class="mb-4 flex items-start gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-800"
                  >
                    <UIcon name="i-lucide-message-square" class="size-[22px]" />
                  </div>
                  <div>
                    <h3 class="m-0 text-lg font-semibold leading-6">Комментарий к заявке</h3>
                    <p class="mb-0 mt-1 text-sm leading-6 text-slate-500">
                      Укажите пожелания по размещению, времени заезда или другую важную информацию.
                    </p>
                  </div>
                </div>

                <UFormField name="comment" label="Комментарий" class="w-full">
                  <UTextarea
                    v-model="submitFormData.comment"
                    :rows="4"
                    class="w-full"
                    placeholder="Например: нужен ранний заезд, важен вид из окна, едем с детьми"
                  />
                </UFormField>
              </section>

              <section>
                <div class="mb-4 flex items-start gap-3">
                  <div
                    class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-800"
                  >
                    <UIcon name="i-lucide-shield-check" class="size-[22px]" />
                  </div>
                  <div>
                    <h3 class="m-0 text-lg font-semibold leading-6">Подтверждение</h3>
                    <p class="mb-0 mt-1 text-sm leading-6 text-slate-500">
                      Перед отправкой подтвердите согласие на обработку персональных данных.
                    </p>
                  </div>
                </div>

                <UFormField name="consent">
                  <UCheckbox v-model="submitFormData.consent" color="primary" class="mb-2">
                    <template #label>
                      <span class="text-sm text-secondary-500">
                        Я соглашаюсь с
                        <NuxtLink to="/obrabotka-personalnyh-dannyh" class="ml-1">
                          обработкой персональных данных
                        </NuxtLink>
                      </span>
                    </template>
                  </UCheckbox>
                </UFormField>

                <UAlert
                  v-if="dateError"
                  color="error"
                  variant="subtle"
                  description="Выберите даты заезда и выезда"
                />
                <UAlert
                  v-if="submitError"
                  color="error"
                  variant="subtle"
                  :description="serverErrors[0] || 'Заявка не отправлена, возникла ошибка'"
                />
                <UButton type="submit" block color="primary" size="lg" :loading="pending">
                  Отправить заявку
                </UButton>
              </section>
            </UForm>
          </div>
        </div>

        <div v-else class="min-h-0 flex-1 overflow-y-auto">
          <div class="mx-auto box-border w-full max-w-[600px] px-6 py-10 text-center">
            <UIcon name="i-lucide-circle-check" class="size-28 mb-5 text-success" />
            <h2 class="mb-4 text-2xl font-semibold">Заявка успешно отправлена</h2>
            <p class="mb-6 text-sm leading-6 text-slate-500">
              Дождитесь пока вам перезвонит владелец жилья, чтобы уточнить данные.
            </p>
            <UButton @click="goBack">Вернуться назад</UButton>
          </div>
        </div>
  </AppModal>
</template>
