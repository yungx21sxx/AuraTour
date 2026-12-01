<template>
  <UForm :validate="validate" :state="state" @submit="submit">
    <p class="m-0 mb-5 text-sm leading-relaxed text-secondary-500">
      Код отправили на
      <span class="font-medium text-primary-700">{{ maskEmail(currentEmail) }}</span>.
      Введите его ниже.
    </p>
    <UFormField name="code" class="mb-5">
      <div class="flex justify-center">
        <UPinInput v-model="otpDigits" :length="6" size="lg" otp autofocus />
      </div>
    </UFormField>

    <BtnPrimary type="submit" :loading="isLoading" block class="rounded-full"> Подтвердить </BtnPrimary>
    <div class="mt-4 flex flex-col gap-2 text-sm text-secondary-500">
      <p class="m-0">
        Не получили код?
        <button
          type="button"
          class="cursor-pointer border-0 bg-transparent p-0 font-medium text-primary-700 disabled:cursor-default disabled:text-secondary-400"
          :disabled="isResendDisabled"
          @click="sendNewCode"
        >
          {{
            !isResendDisabled ? 'Отправить новый' : `Повторно через ${remainingTime} с`
          }}
        </button>
      </p>
      <p class="m-0">
        <button
          type="button"
          class="cursor-pointer border-0 bg-transparent p-0 font-medium text-primary-700"
          @click="stepBack"
        >
          Изменить почту
        </button>
      </p>
    </div>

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
  import { computed, reactive, ref, watch } from 'vue';
  import { ApiError, apiFetch, readApiErrorMessages } from '~/common/api/client';
  import { AuthAPI } from '~/modules/Auth/api/auth.api';
  import useAuthStep from '~/modules/Auth/composables/useAuthStep';
  import type { IAuthUser } from '~/modules/Auth/types/user.types';

  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';

  const maskEmail = (email: string) => {
    const [localPart, domain] = email.split('@');
    if (!localPart || !domain) {
      return email;
    }
    const maskedLocalPart = localPart.length > 2 ? `${localPart.substring(0, 2)}...` : localPart;
    return `${maskedLocalPart}@${domain}`;
  };

  const { authStep, updateAuthStep } = useAuthStep();
  const currentEmail = computed(() => authStep.value.email ?? '');

  const emit = defineEmits<{
    onSuccess: [user: IAuthUser];
  }>();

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

      await apiFetch('/api/auth/send-verification-code', {
        method: 'POST',
        body: {
          email: currentEmail.value,
        },
      });
      startResendTimer();
    } catch (error: unknown) {
      serverErrors.value = readApiErrorMessages(error, 'Произошла ошибка при подтверждении кода');
    }
  }

  const otpDigits = ref<string[]>([]);
  const state = reactive({ code: '' });
  function validate(form: { code: string }) {
    if (form.code.length === 6) return [];
    return [{ name: 'code', message: 'Код должен содержать 6 цифр' }];
  }

  watch(otpDigits, (digits) => {
    state.code = digits.join('');
  }, { deep: true });

  const isLoading = ref(false);
  const serverErrors = ref<string[]>([]);

  const submit = async () => {
    isLoading.value = true;
    serverErrors.value = [];

    try {
      if (!currentEmail.value) {
        serverErrors.value = ['Не удалось определить email для подтверждения'];
        return;
      }

      const user = await AuthAPI.verifyAuth(authStep.value.authType, {
        email: currentEmail.value,
        code: state.code,
      });
      emit('onSuccess', user);
    } catch (error: unknown) {
      if (error instanceof ApiError) {
        serverErrors.value = [error.message || error.statusMessage];
      } else {
        serverErrors.value = ['Произошла ошибка при подтверждении кода'];
      }
    } finally {
      isLoading.value = false;
    }
  };
</script>
