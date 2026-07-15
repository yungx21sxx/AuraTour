<script setup lang="ts">
  import useAuthModal from '~/modules/Auth/composables/useAuthModal';
  import useAuthStep from '~/modules/Auth/composables/useAuthStep';
  import { useAuth } from '~/modules/Auth/composables/useAuth';
  import { mdiClose } from '@mdi/js';
  import RegisrationForm from '~/modules/Auth/components/RegisrationForm.vue';
  import LoginForm from '~/modules/Auth/components/LoginForm.vue';
  import OtpConfirmForm from '~/modules/Auth/components/OtpConfirmForm.vue';
  import type { IAuthUser } from '~/modules/Auth/types/user.types';
  const { authModalIsOpen, closeAuthModal } = useAuthModal();

  const { isMobile } = useDevice();

  const { authStep, updateAuthStep, resetAuthStep } = useAuthStep();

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

  function onAuthSuccess(userResponse: IAuthUser) {
    const { setAuthUser } = useAuth();
    setAuthUser(userResponse);
    resetAuthStep();
    closeAuthModal();
  }
</script>

<template>
  <v-dialog v-model="authModalIsOpen" :fullscreen="isMobile" max-width="500px">
    <v-card class="modal">
      <v-card-item>
        <div class="modal__header">
          <v-btn
            class="close-btn"
            color="#7059FF"
            :icon="mdiClose"
            variant="tonal"
            density="comfortable"
            @click="closeAuthModal"
          />
        </div>
        <v-window v-model="authStep.step">
          <v-window-item value="AUTH-PENDING">
            <h2 class="title">Войти или создать аккаунт</h2>
            <v-tabs v-model="authStep.authType" align-tabs="center" color="#7059FF">
              <v-tab value="LOGIN">Вход</v-tab>
              <v-tab value="REGISTRATION">Регистрация</v-tab>
            </v-tabs>
            <v-tabs-window v-model="authStep.authType">
              <v-tabs-window-item value="LOGIN">
                <LoginForm @on-success="onLoginSuccess" />
              </v-tabs-window-item>
              <v-tabs-window-item value="REGISTRATION">
                <RegisrationForm @on-success="onRegistrationSuccess" />
              </v-tabs-window-item>
            </v-tabs-window>
            <!--						<p class="text-main mb-4 text-gray">Воити или зарегестрироваться через соц. сети</p>-->
            <!--						<div id="vk-widget-container"></div>-->
          </v-window-item>
          <v-window-item value="CONFIRM-CODE">
            <OtpConfirmForm @on-success="onAuthSuccess" />
          </v-window-item>
        </v-window>

        <p class="policy text-gray">
          Совершая авторизацию, вы соглашаетесь c
          <NuxtLink to="/obrabotka-personalnyh-dannyh">обработкой персональных данных</NuxtLink> и
          <NuxtLink to="/polzovatelskoe-soglashenie"
            >условиями пользовательских соглашений</NuxtLink
          >
        </p>
      </v-card-item>
    </v-card>
  </v-dialog>
</template>

<style scoped lang="scss">
  .modal {
    text-align: center;

    &__header {
      display: flex;
      justify-content: end;
      margin-bottom: 8px;
    }
    .title {
      margin-bottom: 16px;
    }
  }

  .policy {
    font-size: 12px;
  }
</style>
