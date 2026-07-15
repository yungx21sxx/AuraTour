<script setup lang="ts">
  import {
    mdiAccountGroupOutline,
    mdiAccountOutline,
    mdiCarOutline,
    mdiEmailOutline,
    mdiShieldCheckOutline,
    mdiTextBoxOutline,
  } from '@mdi/js';
  import type { PropType } from 'vue';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import type {
    BookingFormData,
    BookingGuest,
    BookingPeopleCount,
  } from '~/modules/Listing/entities/booking/model/checkout.types';

  const props = defineProps({
    submitButtonText: {
      type: String,
      default: 'Отправить заявку',
    },
    pending: {
      type: Boolean,
      default: false,
    },
    submitError: {
      type: Boolean,
      default: false,
    },
    initialData: {
      type: Object as PropType<Partial<BookingFormData>>,
      default: () => ({}),
    },
    isAlean: {
      type: Boolean,
      default: false,
    },
    peopleCount: {
      type: Object as PropType<BookingPeopleCount>,
      default: () => ({
        adults: 1,
        children: 0,
        childrenAges: [],
      }),
    },
  });

  const emit = defineEmits<{
    (event: 'submit', value: BookingFormData): void;
  }>();

  const authUser = useAuthUser();
  const personalDataConsent = ref(false);
  const additionalGuestsCount = ref(0);

  const formRules = {
    name: [(value: string) => Boolean(value) || 'Введите имя'],
    surname: [(value: string) => Boolean(value) || 'Введите фамилию'],
    phone: [(value: string) => Boolean(value) || 'Введите номер'],
    email: [(value: string) => Boolean(value) || 'Введите email'],
    personalDataConsent: [(value: boolean) => value || 'Необходимо согласие на обработку данных'],
  };

  const formRef = ref<{
    validate: () => Promise<{ valid: boolean }>;
  } | null>(null);

  const formData = ref<BookingFormData>({
    userName: props.initialData.userName || authUser.value?.name || '',
    userSurname: props.initialData.userSurname || authUser.value?.surname || '',
    userPhone: props.initialData.userPhone || authUser.value?.phone || '',
    userEmail: props.initialData.userEmail || authUser.value?.email || '',
    comment: props.initialData.comment || '',
    transfer: props.initialData.transfer || false,
    transferComment: props.initialData.transferComment || '',
    guests: props.initialData.guests || [],
  });

  function syncGuests() {
    const guests: BookingGuest[] = [...formData.value.guests];

    while (guests.length < additionalGuestsCount.value) {
      guests.push({
        name: '',
        surname: '',
      });
    }

    formData.value.guests = guests.slice(0, additionalGuestsCount.value);
  }

  watch(
    () => props.peopleCount,
    (value) => {
      if (!props.isAlean) {
        return;
      }

      additionalGuestsCount.value = value.adults + value.childrenAges.length - 1;
      syncGuests();
    },
    {
      immediate: true,
      deep: true,
    },
  );

  async function submitForm() {
    if (!formRef.value) {
      console.error('Форма бронирования недоступна');
      return;
    }

    const { valid } = await formRef.value.validate();
    if (!valid) {
      return;
    }

    if (props.isAlean && additionalGuestsCount.value > 0) {
      const hasEmptyGuest = formData.value.guests.some((guest) => {
        return !guest.name.trim() || !guest.surname.trim();
      });

      if (hasEmptyGuest) {
        return;
      }
    }

    emit('submit', formData.value);
  }
</script>

<template>
  <v-form ref="formRef" class="space-y-5" @submit.prevent="submitForm">
    <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div class="mb-5 flex items-start gap-4">
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-primary"
        >
          <v-icon :icon="mdiAccountOutline" size="22" />
        </div>
        <div>
          <h3 class="text-xl font-semibold text-slate-900">Данные основного гостя</h3>
          <p class="mt-1 text-sm leading-6 text-slate-500">
            Укажите взрослого гостя, на которого оформляется заявка.
          </p>
        </div>
      </div>

      <div class="grid gap-4 md:grid-cols-2">
        <v-text-field
          v-model="formData.userName"
          variant="outlined"
          density="comfortable"
          rounded="xl"
          required
          label="Имя"
          :rules="formRules.name"
        />
        <v-text-field
          v-model="formData.userSurname"
          variant="outlined"
          density="comfortable"
          rounded="xl"
          required
          label="Фамилия"
          :rules="formRules.surname"
        />
      </div>

      <div class="mt-4 grid gap-4">
        <PhoneInput
          v-model="formData.userPhone"
          variant="outlined"
          density="comfortable"
          rounded="xl"
          required
          :rules="formRules.phone"
        />
        <v-text-field
          v-model="formData.userEmail"
          variant="outlined"
          density="comfortable"
          rounded="xl"
          required
          label="Email"
          :prepend-inner-icon="mdiEmailOutline"
          :rules="formRules.email"
        />
      </div>

      <v-alert class="mt-4" type="info" color="primary" variant="outlined" rounded="xl">
        Мы отправим ваучер с деталями бронирования на почту сразу после подтверждения. После
        отправки заявки для вас автоматически создастся личный кабинет со статусом брони.
      </v-alert>
    </div>

    <div
      v-if="isAlean && additionalGuestsCount > 0"
      class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"
    >
      <div class="mb-5 flex items-start gap-4">
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-50 text-sky-600"
        >
          <v-icon :icon="mdiAccountGroupOutline" size="22" />
        </div>
        <div>
          <h4 class="text-xl font-semibold text-slate-900">Дополнительные гости</h4>
          <p class="mt-1 text-sm leading-6 text-slate-500">
            Заполните данные остальных гостей для оформления брони.
          </p>
        </div>
      </div>

      <div class="space-y-4">
        <div
          v-for="(guest, index) in formData.guests"
          :key="index"
          class="rounded-2xl border border-slate-200 bg-slate-50 p-4"
        >
          <div class="mb-4">
            <div class="text-base font-semibold text-slate-900">Гость {{ index + 2 }}</div>
            <div class="text-sm text-slate-500">Дополнительный участник поездки</div>
          </div>

          <div class="grid gap-4 md:grid-cols-2">
            <v-text-field
              v-model="guest.name"
              variant="outlined"
              density="comfortable"
              rounded="xl"
              required
              label="Имя"
              :rules="formRules.name"
            />
            <v-text-field
              v-model="guest.surname"
              variant="outlined"
              density="comfortable"
              rounded="xl"
              required
              label="Фамилия"
              :rules="formRules.surname"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div class="mb-5 flex items-start gap-4">
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700"
        >
          <v-icon :icon="mdiTextBoxOutline" size="22" />
        </div>
        <div>
          <h4 class="text-xl font-semibold text-slate-900">Пожелания к бронированию</h4>
          <p class="mt-1 text-sm leading-6 text-slate-500">
            Здесь можно оставить комментарий и детали по трансферу.
          </p>
        </div>
      </div>

      <v-textarea
        v-model="formData.comment"
        variant="outlined"
        rounded="xl"
        rows="5"
        auto-grow
        placeholder="Дополнительная информация и ваши пожелания"
        label="Комментарий"
      />

      <div class="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="inline-flex items-center gap-3 text-sm font-medium text-slate-900">
            <v-icon :icon="mdiCarOutline" size="20" />
            <span>Нужен ли вам трансфер?</span>
          </div>
          <v-switch v-model="formData.transfer" hide-details="auto" color="primary" inset />
        </div>

        <div v-if="formData.transfer" class="mt-4">
          <v-textarea
            v-model="formData.transferComment"
            variant="outlined"
            rounded="xl"
            rows="3"
            auto-grow
            placeholder="Напишите, откуда вас встретить, время прибытия и другие детали"
            label="Детали трансфера"
          />
        </div>
      </div>
    </div>

    <div class="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div class="mb-5 flex items-start gap-4">
        <div
          class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600"
        >
          <v-icon :icon="mdiShieldCheckOutline" size="22" />
        </div>
        <div>
          <h4 class="text-xl font-semibold text-slate-900">Подтверждение заявки</h4>
          <p class="mt-1 text-sm leading-6 text-slate-500">
            Перед отправкой подтвердите согласие на обработку персональных данных.
          </p>
        </div>
      </div>

      <v-checkbox
        v-model="personalDataConsent"
        :rules="formRules.personalDataConsent"
        color="primary"
        hide-details="auto"
      >
        <template #label>
          <span class="text-sm text-slate-600">
            Я соглашаюсь с
            <NuxtLink to="/obrabotka-personalnyh-dannyh" class="ml-1 text-primary">
              обработкой персональных данных
            </NuxtLink>
          </span>
        </template>
      </v-checkbox>

      <div class="mt-4 flex justify-center">
        <v-btn
          max-width="520px"
          width="100%"
          rounded="xl"
          size="large"
          color="primary"
          type="submit"
          :loading="pending"
        >
          {{ submitButtonText }}
        </v-btn>
      </div>

      <v-alert
        v-if="submitError"
        class="mt-4"
        type="error"
        variant="tonal"
        rounded="xl"
        text="Заявка не отправлена, возникла ошибка"
      />
    </div>

    <p class="text-center text-sm leading-6 text-slate-500">
      Отправляя заявку на бронирование, вы соглашаетесь с
      <NuxtLink to="/obrabotka-personalnyh-dannyh" class="text-primary">
        обработкой персональных данных
      </NuxtLink>
      и
      <NuxtLink to="/polzovatelskoe-soglashenie" class="text-primary">
        условиями пользовательских соглашений
      </NuxtLink>
    </p>
  </v-form>
</template>
