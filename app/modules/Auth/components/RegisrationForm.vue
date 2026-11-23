<template>
  <v-form ref="formRef" style="margin: 24px 0" @submit.prevent="submit">
    <v-text-field v-model="emailInput" label="Почта" :rules="emailRules" required></v-text-field>

    <v-text-field v-model="firstName" label="Имя" :rules="nameRules" required></v-text-field>

    <v-text-field v-model="lastName" label="Фамилия" :rules="nameRules" required></v-text-field>

    <v-text-field v-model="patronymic" label="Отчество"></v-text-field>

    <PhoneInput v-model="phone" :rules="nameRules" required label="Номер телефона" type="tel"></PhoneInput>

    <BtnPrimary type="submit" :loading="isLoading" block> Зарегистрироваться </BtnPrimary>

    <div v-if="serverErrors.length" style="color: red; margin-top: 16px">
      <ul>
        <li v-for="(error, index) in serverErrors" :key="index">
          {{ error }}
        </li>
      </ul>
    </div>
  </v-form>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';

  import { readApiErrorMessages } from '~/common/api/client';
  import { AuthAPI } from '~/modules/Auth/api/auth.api';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';

  const emit = defineEmits<{
    onSuccess: [email: string];
  }>();

  const formRef = ref();

  const emailInput = ref('');
  const firstName = ref('');
  const lastName = ref('');
  const patronymic = ref('');
  const phone = ref('');

  const isLoading = ref(false);
  const serverErrors = ref<string[]>([]);

  const emailRules = [
    (v: string) => !!v || 'Почта обязательна для заполнения',
    (v: string) => /.+@.+\..+/.test(v) || 'Некорректный формат почты',
  ];

  const nameRules = [(v: string) => !!v || 'Поле обязательно для заполнения'];

  const submit = async () => {
    if (formRef.value) {
      const { valid } = await formRef.value.validate();
      if (!valid) {
        return;
      }
    } else {
      console.error('Form ref is not defined');
      return;
    }

    isLoading.value = true;
    serverErrors.value = [];
    try {
      const response = (await AuthAPI.registration({
        email: emailInput.value.toLowerCase().trim(),
        name: firstName.value.trim(),
        surname: lastName.value.trim(),
        patronymic: patronymic.value.trim() || undefined,
        phone: phone.value || undefined,
      })) as { email?: string | null };
      emit('onSuccess', response.email ?? emailInput.value.toLowerCase().trim());
    } catch (error: unknown) {
      serverErrors.value = readApiErrorMessages(error, 'Произошла ошибка при регистрации');
    } finally {
      isLoading.value = false;
    }
  };
</script>
