<template>
  <v-form ref="formRef" @submit.prevent="submit">
    <h2 class="title">Подтвердите ваш код</h2>
    <p class="info">
      Мы отправили код подтверждения на адрес
      <span class="text-md3-primary">{{ maskEmail(currentEmail) }}</span
      >. Пожалуйста, проверьте вашу почту и введите код ниже.
    </p>
    <v-otp-input
      v-model="otpCode"
      length="6"
      type="number"
      :rules="otpRules"
      auto-focus
    ></v-otp-input>

    <BtnPrimary type="submit" :loading="isLoading" class="btn mb-8" width="200px">
      Подтвердить
    </BtnPrimary>
    <div class="text-caption action text-sm mb-4">
      Не получили код?
      <a href="#" @click.prevent="sendNewCode">{{
        !isResendDisabled ? 'Отправить новый' : `Повторно отправить через ${remainingTime}с`
      }}</a>
    </div>
    <div class="text-caption text-sm mb-4">
      Изменить почту? <a href="#" @click.prevent="stepBack">Вернуться назад</a>
    </div>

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
  import { computed, ref } from 'vue';
  import type { VForm } from 'vuetify/components';
  import { AuthAPI } from '~/modules/Auth/api/auth.api';
  import useAuthStep from '~/modules/Auth/composables/useAuthStep';
  import type { IAuthUser } from '~/modules/Auth/types/user.types';

  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';

  const maskEmail = (email: string) => {
    const [localPart, domain] = email.split('@');
    if (!localPart || !domain) {
      return email;
    }
    // Оставляем первые 2 символа локальной части и заменяем остальное на точки
    const maskedLocalPart = localPart.length > 2 ? `${localPart.substring(0, 2)}...` : localPart;
    return `${maskedLocalPart}@${domain}`;
  };

  const { authStep, updateAuthStep } = useAuthStep();
  const currentEmail = computed(() => authStep.value.email ?? '');

  const emit = defineEmits<{
    onSuccess: [user: IAuthUser];
  }>();

  const formRef = ref<InstanceType<typeof VForm>>();
  const isResendDisabled = ref(true);
  const remainingTime = ref(60);
  let resendInterval: NodeJS.Timeout | null = null;

  function stepBack() {
    updateAuthStep({
      step: 'AUTH-PENDING',
      authType: authStep.value.authType,
      email: authStep.value.email,
    });
  }

  const startResendTimer = () => {
    isResendDisabled.value = true;
    remainingTime.value = 60;

    resendInterval = setInterval(() => {
      if (remainingTime.value > 0) {
        remainingTime.value--;
      } else {
        clearInterval(resendInterval as NodeJS.Timeout);
        isResendDisabled.value = false;
      }
    }, 1000);
  };

  startResendTimer();

  async function sendNewCode() {
    try {
      if (isResendDisabled.value) return;
      if (!currentEmail.value) {
        serverErrors.value = ['Не удалось определить email для повторной отправки кода'];
        return;
      }

      await $fetch('/api/auth/send-verification-code', {
        method: 'POST',
        body: {
          email: currentEmail.value,
        },
      });
      startResendTimer();
    } catch (error: unknown) {
      const h3Error = error as H3Error<{ message?: string }>;
      console.log(h3Error);
      if (h3Error?.data?.message) {
        serverErrors.value = [h3Error.data.message];
      } else {
        serverErrors.value = ['Произошла ошибка при подтверждении кода'];
      }
    }
  }

  const otpCode = ref('');
  const isLoading = ref(false);
  const serverErrors = ref<string[]>([]);

  const otpRules = [
    (v: string) => !!v || 'Код обязателен для заполнения',
    (v: string) => v.length === 6 || 'Код должен содержать 6 цифр',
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
      if (!currentEmail.value) {
        serverErrors.value = ['Не удалось определить email для подтверждения'];
        return;
      }

      const user = await AuthAPI.verifyAuth(authStep.value.authType, {
        email: currentEmail.value,
        code: otpCode.value,
      });
      emit('onSuccess', user);
    } catch (error: unknown) {
      const h3Error = error as H3Error<{ message?: string }>;
      if (h3Error?.data?.message) {
        serverErrors.value = [h3Error.data.message];
      } else {
        serverErrors.value = ['Произошла ошибка при подтверждении кода'];
      }
    } finally {
      isLoading.value = false;
    }
  };
</script>

<style scoped lang="scss">
  .info {
    font-size: 14px;
    margin-top: 16px;
    margin-bottom: 16px;
    @apply text-md3-onSurfaceVariant;
  }
  .btn {
    margin-top: 16px;
    margin-bottom: 32px;
  }
</style>
