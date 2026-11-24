<script setup lang="ts">
  import { mdiCarOutline, mdiEmailOutline } from '@mdi/js';
  import type { PropType } from 'vue';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';
  import { useAuthUser } from '~/common/auth/useAuthUser';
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
    userPatronymic:
      props.initialData.userPatronymic || authUser.value?.patronymic || '',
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
        patronymic: '',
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
  <v-form ref="formRef" class="guest-form" @submit.prevent="submitForm">
    <div>
      <h2 class="guest-form__title">Данные гостя</h2>
      <p class="guest-form__lead">На этого человека оформим заявку.</p>

      <div class="grid gap-0 md:gap-4 md:grid-cols-3">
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
        <v-text-field
          v-model="formData.userPatronymic"
          variant="outlined"
          density="comfortable"
          rounded="xl"
          label="Отчество"
        />
      </div>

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

      <p class="guest-form__note">После подтверждения ваучер придёт на эту почту.</p>
    </div>

    <div v-if="isAlean && additionalGuestsCount > 0" class="guest-form__block">
      <h3 class="guest-form__title">Остальные гости</h3>
      <p class="guest-form__lead">Имя и фамилия каждого, кто едет вместе с вами.</p>

      <div class="space-y-4">
        <div v-for="(guest, index) in formData.guests" :key="index">
          <div class="mb-3 text-sm font-semibold text-[#1b1b21]">Гость {{ index + 2 }}</div>

          <div class="grid gap-0 md:gap-4 md:grid-cols-3">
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
            <v-text-field
              v-model="guest.patronymic"
              variant="outlined"
              density="comfortable"
              rounded="xl"
              label="Отчество"
            />
          </div>
        </div>
      </div>
    </div>

    <div class="guest-form__block">
      <h3 class="guest-form__title">Пожелания</h3>

      <v-textarea
        v-model="formData.comment"
        variant="outlined"
        rounded="xl"
        rows="5"
        auto-grow
        placeholder="Дополнительная информация и ваши пожелания"
        label="Комментарий"
      />

      <div>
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

    <div class="guest-form__block">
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

    <p class="guest-form__legal">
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

<style scoped lang="scss">
  .guest-form {
    display: flex;
    flex-direction: column;
    gap: 28px;
  }

  .guest-form__block {
    padding-top: 4px;
  }

  .guest-form__title {
    margin: 0 0 12px;
    font-size: 18px;
    font-weight: 600;
    line-height: 1.3;
    color: #1b1b21;
  }

  .guest-form__lead,
  .guest-form__note,
  .guest-form__legal {
    font-size: 14px;
    line-height: 1.45;
    color: var(--md3-onSurfaceVariant);
  }

  .guest-form__lead {
    margin: -8px 0 14px;
  }

  .guest-form__note {
    margin: 8px 0 0;
  }

  .guest-form__legal {
    margin: 0;
  }

  .guest-form__legal :deep(a),
  .guest-form :deep(.v-label a) {
    color: var(--md3-primary);
  }
</style>
