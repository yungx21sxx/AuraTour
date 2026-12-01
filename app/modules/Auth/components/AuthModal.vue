<script setup lang="ts">
  import { useAuth } from '~/common/auth/useAuth';
  import useAuthModal from '~/common/auth/useAuthModal';
  import useAuthStep from '~/modules/Auth/composables/useAuthStep';
  import RegisrationForm from '~/modules/Auth/components/RegisrationForm.vue';
  import LoginForm from '~/modules/Auth/components/LoginForm.vue';
  import OtpConfirmForm from '~/modules/Auth/components/OtpConfirmForm.vue';
  import type { IAuthUser } from '~/modules/Auth/types/user.types';
  import AppModal from '~/common/ui/base/AppModal.vue';

  const { authModalIsOpen, closeAuthModal } = useAuthModal();
  const { authStep, updateAuthStep, resetAuthStep } = useAuthStep();

  const isConfirmStep = computed(() => authStep.value.step === 'CONFIRM-CODE');

  function setAuthType(type: 'LOGIN' | 'REGISTRATION') {
    updateAuthStep({ ...authStep.value, authType: type });
  }

  function onLoginSuccess(email: string) {
    updateAuthStep({
      step: 'CONFIRM-CODE',
      authType: 'LOGIN',
      email: email,
    });
  }

  function onRegistrationSuccess(email: string) {
    updateAuthStep({
      step: 'CONFIRM-CODE',
      authType: 'REGISTRATION',
      email: email,
    });
  }

  async function onAuthSuccess(_userResponse: IAuthUser) {
    const { refreshAuthUser } = useAuth();
    await refreshAuthUser();
    resetAuthStep();
    closeAuthModal();
  }
</script>

<template>
  <AppModal
    v-model:open="authModalIsOpen"
    :title="isConfirmStep ? 'Подтвердите почту' : 'Войти или создать аккаунт'"
    :description="isConfirmStep ? undefined : 'Код придёт на почту, пароль не нужен'"
  >
        <div
          v-if="!isConfirmStep"
          class="mb-5 grid grid-cols-2 rounded-full bg-neutral-100 p-1"
        >
          <button
            type="button"
            class="h-9 cursor-pointer rounded-full border-0 text-sm font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
            :class="
              authStep.authType === 'LOGIN'
                ? 'bg-white text-secondary-900 shadow-sm'
                : 'bg-transparent text-secondary-500'
            "
            @click="setAuthType('LOGIN')"
          >
            Вход
          </button>
          <button
            type="button"
            class="h-9 cursor-pointer rounded-full border-0 text-sm font-medium transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
            :class="
              authStep.authType === 'REGISTRATION'
                ? 'bg-white text-secondary-900 shadow-sm'
                : 'bg-transparent text-secondary-500'
            "
            @click="setAuthType('REGISTRATION')"
          >
            Регистрация
          </button>
        </div>

        <LoginForm v-if="!isConfirmStep && authStep.authType === 'LOGIN'" @on-success="onLoginSuccess" />
        <RegisrationForm
          v-else-if="!isConfirmStep"
          @on-success="onRegistrationSuccess"
        />
        <OtpConfirmForm v-else @on-success="onAuthSuccess" />

        <template #footer>
          <p class="m-0 text-center text-xs leading-relaxed text-secondary-500">
            Совершая авторизацию, вы соглашаетесь с
            <NuxtLink to="/obrabotka-personalnyh-dannyh" class="text-primary-700">
              обработкой персональных данных
            </NuxtLink>
            и
            <NuxtLink to="/polzovatelskoe-soglashenie" class="text-primary-700">
              условиями пользовательских соглашений
            </NuxtLink>
          </p>
        </template>
  </AppModal>
</template>
