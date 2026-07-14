<template>
  <v-form ref="formRef" class="booking-form" @submit.prevent="submitForm">
    <v-sheet border class="booking-form__section booking-form__section--hero">
      <div class="booking-form__section-head">
        <div class="booking-form__icon booking-form__icon--primary">
          <v-icon :icon="mdiAccountOutline" size="22" />
        </div>
        <div>
          <h3 class="booking-form__title">Данные основного гостя</h3>
          <p class="booking-form__subtitle">
            Укажите взрослого гостя, на которого оформляется заявка.
          </p>
        </div>
      </div>

      <div class="booking__main-info">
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

      <div class="booking-form__contact-grid">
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

      <v-alert type="info" color="primary" variant="outlined" rounded="xl">
        Мы отправим ваучер с деталями бронирования на вашу почту сразу после подтверждения. После
        отправки заявки для вас автоматически создастся личный кабинет, где можно будет следить за
        статусом бронирования.
      </v-alert>
    </v-sheet>

    <v-sheet v-if="isAlean && additionalGuestsCount > 0" border class="booking-form__section">
      <div class="booking-form__section-head">
        <div class="booking-form__icon booking-form__icon--secondary">
          <v-icon :icon="mdiAccountGroupOutline" size="22" />
        </div>
        <div>
          <h4 class="booking-form__title">Дополнительные гости</h4>
          <p class="booking-form__subtitle">
            Заполните данные остальных гостей для оформления брони.
          </p>
        </div>
      </div>

      <div class="booking-form__guest-list">
        <v-sheet
          v-for="(guest, index) in formData.guests"
          :key="index"
          class="booking-form__guest-card"
        >
          <div class="guest-header">
            <div>
              <div class="booking-form__guest-title">Гость {{ index + 2 }}</div>
              <div class="booking-form__guest-subtitle">Дополнительный участник поездки</div>
            </div>
          </div>

          <div class="booking-form__guest-fields">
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
        </v-sheet>
      </div>
    </v-sheet>

    <v-sheet border class="booking-form__section">
      <div class="booking-form__section-head">
        <div class="booking-form__icon booking-form__icon--neutral">
          <v-icon :icon="mdiTextBoxOutline" size="22" />
        </div>
        <div>
          <h4 class="booking-form__title">Пожелания к бронированию</h4>
          <p class="booking-form__subtitle">
            Здесь можно оставить комментарий и указать детали по трансферу.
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

      <v-sheet class="booking-form__transfer-card">
        <div class="booking-form__transfer-head">
          <div class="booking-form__transfer-label">
            <v-icon :icon="mdiCarOutline" size="20" />
            <span>Нужен ли вам трансфер?</span>
          </div>
          <v-switch v-model="formData.transfer" hide-details="auto" color="primary" inset />
        </div>

        <v-expand-transition>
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
        </v-expand-transition>
      </v-sheet>
    </v-sheet>

    <v-sheet border class="booking-form__section booking-form__section--consent">
      <div class="booking-form__section-head">
        <div class="booking-form__icon booking-form__icon--success">
          <v-icon :icon="mdiShieldCheckOutline" size="22" />
        </div>
        <div>
          <h4 class="booking-form__title">Подтверждение заявки</h4>
          <p class="booking-form__subtitle">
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
          <span class="text-sm text-md3-onSurfaceVariant">
            Я соглашаюсь с
            <NuxtLink to="/obrabotka-personalnyh-dannyh" class="ml-1">
              обработкой персональных данных
            </NuxtLink>
          </span>
        </template>
      </v-checkbox>

      <div class="booking__btn">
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
        type="error"
        variant="tonal"
        rounded="xl"
        class="mt-4"
        text="Заявка не отправлена, возникла ошибка"
      />
    </v-sheet>

    <p class="policy text-md3-onSurfaceVariant text-center">
      Отправляя заявку на бронирование, вы соглашаетесь c
      <NuxtLink to="/obrabotka-personalnyh-dannyh">обработкой персональных данных</NuxtLink> и
      <NuxtLink to="/polzovatelskoe-soglashenie">условиями пользовательских соглашений</NuxtLink>
    </p>
  </v-form>
</template>

<script setup lang="ts">
  import {
    mdiAccountGroupOutline,
    mdiAccountOutline,
    mdiCarOutline,
    mdiEmailOutline,
    mdiShieldCheckOutline,
    mdiTextBoxOutline,
  } from '@mdi/js';
  import { ref, watch } from 'vue';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';

  interface Guest {
    name: string;
    surname: string;
  }

  interface BookingFormData {
    userName: string;
    userSurname: string;
    userPhone: string;
    userEmail: string;
    comment: string;
    transfer: boolean;
    transferComment: string;
    guests: Guest[];
  }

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
      type: Object as () => Partial<BookingFormData>,
      default: () => ({}),
    },
    isAlean: {
      type: Boolean,
      default: false,
    },
    peopleCount: {
      type: Object as () => { adults: number; children: number; childrenAges: number[] },
      default: () => ({ adults: 1, children: 0, childrenAges: [] }),
    },
  });

  const emit = defineEmits(['submit']);
  const authUser = useAuthUser();

  const additionalGuestsCount = ref(0);
  const personalDataConsent = ref(false);

  // Сначала инициализируем formData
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

  // Инициализация массива гостей
  function initializeGuests() {
    const currentGuests = [...formData.value.guests];
    const newGuestsCount = additionalGuestsCount.value;

    // Если нужно добавить гостей
    if (currentGuests.length < newGuestsCount) {
      for (let i = currentGuests.length; i < newGuestsCount; i++) {
        currentGuests.push({ name: '', surname: '' });
      }
    }
    // Если нужно удалить гостей
    else if (currentGuests.length > newGuestsCount) {
      currentGuests.splice(newGuestsCount);
    }

    formData.value.guests = currentGuests;
  }

  // Теперь watch после объявления formData и initializeGuests
  watch(
    () => props.peopleCount,
    (newValue) => {
      if (props.isAlean) {
        additionalGuestsCount.value = newValue.adults + newValue.childrenAges.length - 1;
        initializeGuests();
      }
    },
    { immediate: true, deep: true },
  );

  const formRules = {
    name: [(v: string) => !!v || 'Введите имя'],
    surname: [(v: string) => !!v || 'Введите фамилию'],
    phone: [(v: string) => !!v || 'Введите номер'],
    email: [(v: string) => !!v || 'Введите email'],
    personalDataConsent: [(v: boolean) => v || 'Необходимо согласие на обработку данных'],
  };

  const formRef = ref<{
    validate: () => Promise<{ valid: boolean }>;
  } | null>(null);

  async function submitForm(): Promise<void> {
    if (formRef.value) {
      const { valid } = await formRef.value.validate();
      if (!valid) {
        return;
      }

      // Проверка заполнения данных дополнительных гостей для ALEAN
      if (props.isAlean && additionalGuestsCount.value > 0) {
        const allGuestsValid = formData.value.guests.every(
          (guest) => guest.name.trim() !== '' && guest.surname.trim() !== '',
        );

        if (!allGuestsValid) {
          // Можно добавить обработку ошибки валидации дополнительных гостей
          return;
        }
      }
    } else {
      console.error('Form ref is not defined');
      return;
    }

    emit('submit', formData.value);
  }
</script>

<style scoped lang="scss">
  .booking-form {
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .booking-form__section {
    padding: 24px;
    background: rgb(var(--v-theme-surface));
    border-color: rgba(148, 163, 184, 0.22) !important;
    box-shadow: 0 18px 50px rgba(15, 23, 42, 0.06);
  }

  .booking-form__section--hero {
    background: linear-gradient(180deg, rgba(248, 250, 252, 0.95), rgba(255, 255, 255, 1));
  }

  .booking-form__section--consent {
    background: linear-gradient(180deg, rgba(248, 250, 252, 0.72), rgba(255, 255, 255, 1));
  }

  .booking-form__section-head {
    display: flex;
    align-items: flex-start;
    gap: 14px;
    margin-bottom: 20px;
  }

  .booking-form__icon {
    width: 44px;
    height: 44px;
    border-radius: 16px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
  }

  .booking-form__icon--primary {
    background: rgba(59, 130, 246, 0.12);
    color: rgb(var(--v-theme-primary));
  }

  .booking-form__icon--secondary {
    background: rgba(14, 165, 233, 0.12);
    color: rgb(var(--v-theme-info));
  }

  .booking-form__icon--neutral {
    background: rgba(100, 116, 139, 0.12);
    color: rgb(var(--v-theme-onSurface));
  }

  .booking-form__icon--success {
    background: rgba(16, 185, 129, 0.12);
    color: rgb(var(--v-theme-success));
  }

  .booking-form__title {
    font-size: 20px;
    line-height: 28px;
    font-weight: 600;
    color: rgb(var(--v-theme-onSurface));
    margin-bottom: 4px;
  }

  .booking-form__subtitle {
    color: rgb(var(--v-theme-onSurfaceVariant));
    font-size: 14px;
    line-height: 22px;
  }

  .booking-form__contact-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .booking-form__info-alert {
    margin-top: 8px;
  }

  .booking-form__guest-list {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .booking-form__guest-card {
    padding: 18px;
    background: rgba(248, 250, 252, 0.85);
    border: 1px solid rgba(148, 163, 184, 0.18);
  }

  .booking-form__guest-title {
    font-size: 16px;
    font-weight: 600;
    color: rgb(var(--v-theme-onSurface));
  }

  .booking-form__guest-subtitle {
    font-size: 13px;
    color: rgb(var(--v-theme-onSurfaceVariant));
    margin-top: 2px;
  }

  .booking-form__guest-fields {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    margin-top: 16px;
  }

  .booking-form__transfer-card {
    margin-top: 4px;
    padding: 18px;
    background: rgba(248, 250, 252, 0.9);
    border: 1px solid rgba(148, 163, 184, 0.18);
  }

  .booking-form__transfer-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .booking-form__transfer-label {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 15px;
    font-weight: 500;
    color: rgb(var(--v-theme-onSurface));
  }

  .booking {
    &__main-info {
      margin-bottom: 16px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;

      @media screen and (max-width: 670px) {
        display: block !important;
      }
    }

    &__btn {
      display: flex;
      justify-content: center;
    }
  }

  .additional-guests {
    background-color: #f9f9f9;
    padding: 16px;
    border-radius: 8px;
    margin-top: 16px;
  }

  .guest-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .policy {
    font-size: 14px;
    line-height: 22px;
    margin-top: -4px;
  }

  @media screen and (max-width: 760px) {
    .booking-form__section {
      padding: 18px;
      border-radius: 24px !important;
    }

    .booking-form__section-head {
      gap: 12px;
      margin-bottom: 16px;
    }

    .booking-form__title {
      font-size: 18px;
      line-height: 26px;
    }

    .booking-form__guest-fields {
      grid-template-columns: 1fr;
    }

    .booking-form__transfer-head {
      align-items: flex-start;
      flex-direction: column;
    }
  }
</style>
