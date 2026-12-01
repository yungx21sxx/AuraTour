<template>
  <UForm :validate="validate" :state="state" class="flex flex-col gap-4" @submit="submit">
    <UFormField name="email" label="Почта" required>
      <UInput
        v-model="state.email"
        type="email"
        placeholder="name@mail.ru"
        autocomplete="email"
        :ui="inputUi"
      />
    </UFormField>

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <UFormField name="firstName" label="Имя" required>
        <UInput v-model="state.firstName" autocomplete="given-name" :ui="inputUi" />
      </UFormField>
      <UFormField name="lastName" label="Фамилия" required>
        <UInput v-model="state.lastName" autocomplete="family-name" :ui="inputUi" />
      </UFormField>
    </div>

    <UFormField name="patronymic" label="Отчество">
      <UInput v-model="state.patronymic" autocomplete="additional-name" :ui="inputUi" />
    </UFormField>

    <div class="[&_[data-slot=root]]:w-full [&_input]:h-11 [&_input]:rounded-xl [&_input]:bg-neutral-50 [&_input]:text-sm [&_input]:ring-neutral-300">
      <PhoneInput v-model="state.phone" name="phone" label="Телефон" />
    </div>

    <BtnPrimary type="submit" :loading="isLoading" block class="rounded-full">
      Зарегистрироваться
    </BtnPrimary>

    <div v-if="serverErrors.length" class="text-error-700">
      <ul>
        <li v-for="(error, index) in serverErrors" :key="index">
          {{ error }}
        </li>
      </ul>
    </div>
  </UForm>
</template>

<script lang="ts" setup>
  import { reactive, ref } from 'vue';

  import { readApiErrorMessages } from '~/common/api/client';
  import { AuthAPI } from '~/modules/Auth/api/auth.api';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';

  const emit = defineEmits<{
    onSuccess: [email: string];
  }>();

  const inputUi = {
    root: 'w-full',
    base: 'h-11 w-full rounded-xl bg-neutral-50 text-sm ring-neutral-300 placeholder:text-secondary-400 focus-visible:bg-white focus-visible:ring-primary-700',
  };

  function validate(form: typeof state) {
    const errors: { name: string; message: string }[] = [];
    const email = form.email.trim();
    if (!email) errors.push({ name: 'email', message: 'Почта обязательна для заполнения' });
    else if (!/.+@.+\..+/.test(email)) {
      errors.push({ name: 'email', message: 'Некорректный формат почты' });
    }
    if (!form.firstName.trim()) {
      errors.push({ name: 'firstName', message: 'Поле обязательно для заполнения' });
    }
    if (!form.lastName.trim()) {
      errors.push({ name: 'lastName', message: 'Поле обязательно для заполнения' });
    }
    if (form.phone && !/^\+?\d{10,15}$/.test(form.phone)) {
      errors.push({ name: 'phone', message: 'Введите номер телефона' });
    }
    return errors;
  }

  const state = reactive({
    email: '',
    firstName: '',
    lastName: '',
    patronymic: '',
    phone: '',
  });

  const isLoading = ref(false);
  const serverErrors = ref<string[]>([]);

  const submit = async () => {
    isLoading.value = true;
    serverErrors.value = [];
    const email = state.email.toLowerCase().trim();
    try {
      const response = (await AuthAPI.registration({
        email,
        name: state.firstName.trim(),
        surname: state.lastName.trim(),
        patronymic: state.patronymic.trim() || undefined,
        phone: state.phone || undefined,
      })) as { email?: string | null };
      emit('onSuccess', response.email ?? email);
    } catch (error: unknown) {
      serverErrors.value = readApiErrorMessages(error, 'Произошла ошибка при регистрации');
    } finally {
      isLoading.value = false;
    }
  };
</script>
