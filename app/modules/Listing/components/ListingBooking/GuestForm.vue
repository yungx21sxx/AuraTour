<template>
  <v-form ref="formRef" @submit.prevent="submitForm">
    <h3 class="mb-2 font-semibold">Информация о гостях</h3>
    <p>Гость, взрослый, на которого оформляется заявка</p>
    <div class="booking__main-info">
      <v-text-field
        v-model="formData.userName"
        variant="outlined"
        required
        label="Имя"
        :rules="formRules.name"
      />
      <v-text-field
        v-model="formData.userSurname"
        variant="outlined"
        required
        label="Фамилия"
        :rules="formRules.surname"
      />
    </div>
    <PhoneInput
      v-model="formData.userPhone"
      variant="outlined"
      class="mb-2"
      required
      :rules="formRules.phone"
    />
    <v-text-field
      v-model="formData.userEmail"
      variant="outlined"
      required
      label="Email"
      :rules="formRules.email"
    />
    <v-alert type="info" class="mb-6">
      Мы отправим ваучер с деталями бронирования на вашу почту сразу после подтверждения. После
      отправки заявки для вас автоматически создастся личный кабинет (если вы не зарегистрированы),
      где можно будет удобно следить за статусом бронирования. Войти в него можно сразу после
      оформления.
    </v-alert>

    <!-- Дополнительные гости для ALEAN -->
    <div v-if="isAlean && additionalGuestsCount > 0" class="mb-6">
      <h4 class="mb-3 font-semibold">Информация о дополнительных гостях</h4>
      <div v-for="(guest, index) in formData.guests" :key="index" class="mb-4">
        <div class="guest-header mb-4">
          <h4>Гость {{ index + 1 }}</h4>
        </div>
        <div>
          <v-text-field
            v-model="formData.guests[index].name"
            variant="outlined"
            required
            label="Имя"
            :rules="formRules.name"
          />
          <v-text-field
            v-model="formData.guests[index].surname"
            variant="outlined"
            required
            label="Фамилия"
            :rules="formRules.surname"
          />
        </div>
        <v-divider v-if="index < formData.guests.length - 1" class="mt-2"></v-divider>
      </div>
    </div>

    <v-textarea
      v-model="formData.comment"
      style="height: 150px !important"
      variant="outlined"
      placeholder="Дополнительная информация и Ваши пожелания:"
      label="Комментарий (Необязательно)"
    />

    <v-switch v-model="formData.transfer" color="blue" label="Нужен ли Вам Трансфер?" />

    <v-textarea
      v-show="formData.transfer"
      v-model="formData.transferComment"
      class="mb-4"
      variant="outlined"
      placeholder="Напишите где вас встречать"
    />

    <div class="booking__btn">
      <v-btn max-width="500px" width="100%" type="submit" :loading="pending">{{
        submitButtonText
      }}</v-btn>
    </div>
    <v-alert
      v-if="submitError"
      type="error"
      class="mb-4 mt-4"
      text="Заявка не отправлена, возникла ошибка"
    ></v-alert>
    <p class="policy text-md3-onSurfaceVariant text-center mt-6">
      Отправляя заявку на бронирование, вы соглашаетесь c
      <NuxtLink to="/obrabotka-personalnyh-dannyh">обработкой персональных данных</NuxtLink> и
      <NuxtLink to="/polzovatelskoe-soglashenie">условиями пользовательских соглашений</NuxtLink>
    </p>
  </v-form>
</template>

<script setup lang="ts">
  import { defineEmits, defineProps, ref, watch } from 'vue';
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
  };

  const formRef = ref<any>();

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
  .booking {
    &__main-info {
      margin-top: 16px;
      margin-bottom: 8px;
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
  }
</style>
