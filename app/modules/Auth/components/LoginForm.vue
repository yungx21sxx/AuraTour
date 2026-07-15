<template>
  <v-form ref="formRef" style="margin: 24px 0" @submit.prevent="submit">
    <p class="text-md3-onSurfaceVariant" style="margin-bottom: 16px">
      Введите свою электронную почту, затем мы отправим на нее код подтверждения.
    </p>
    <v-text-field
      v-model="emailInput"
      label="Почта"
      :rules="emailRules"
      style="margin-bottom: 16px"
      required
      type="email"
    ></v-text-field>

    <BtnPrimary type="submit" :loading="isLoading" block> Получить код </BtnPrimary>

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
  import type { H3Error } from 'h3';
  import { ref } from 'vue';
  import { AuthAPI } from '~/modules/Auth/api/auth.api';
  import BtnPrimary from '~/shared/ui/base/BtnPrimary.vue';

  const emit = defineEmits<{
    onSuccess: [email: string];
  }>();

  const formRef = ref();

  const emailInput = ref('');

  const isLoading = ref(false);
  const serverErrors = ref<string[]>([]);

  const emailRules = [
    (v: string) => !!v || 'Почта обязательна для заполнения',
    (v: string) => /.+@.+\..+/.test(v) || 'Некорректный формат почты',
  ];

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
      const response = (await AuthAPI.login({
        email: emailInput.value.toLowerCase().trim(),
      })) as { email?: string | null };
      emit('onSuccess', response.email ?? emailInput.value.toLowerCase().trim());
    } catch (error: unknown) {
      const h3Error = error as H3Error<{ message?: string }>;
      if (h3Error?.data?.message) {
        serverErrors.value = [h3Error.data.message];
      } else {
        serverErrors.value = ['Произошла ошибка при входе в аккаунт'];
      }
    } finally {
      isLoading.value = false;
    }
  };
</script>
