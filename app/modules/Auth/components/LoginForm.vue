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

    <BtnPrimary type="submit" :loading="isLoading" block class="rounded-full"> Получить код </BtnPrimary>

    <div v-if="serverErrors.length" class="mt-4 text-error-700">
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

  const emit = defineEmits<{
    onSuccess: [email: string];
  }>();

  const inputUi = {
    root: 'w-full',
    base: 'h-11 w-full rounded-xl bg-neutral-50 text-sm ring-neutral-300 placeholder:text-secondary-400 focus-visible:bg-white focus-visible:ring-primary-700',
  };

  function validate(state: { email: string }) {
    const email = state.email.trim();
    if (!email) return [{ name: 'email', message: 'Почта обязательна для заполнения' }];
    if (!/.+@.+\..+/.test(email)) return [{ name: 'email', message: 'Некорректный формат почты' }];
    return [];
  }

  const state = reactive({ email: '' });
  const isLoading = ref(false);
  const serverErrors = ref<string[]>([]);

  const submit = async () => {
    isLoading.value = true;
    serverErrors.value = [];
    const email = state.email.toLowerCase().trim();
    try {
      const response = (await AuthAPI.login({ email })) as { email?: string | null };
      emit('onSuccess', response.email ?? email);
    } catch (error: unknown) {
      serverErrors.value = readApiErrorMessages(error, 'Произошла ошибка при входе в аккаунт');
    } finally {
      isLoading.value = false;
    }
  };
</script>
