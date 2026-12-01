<script setup lang="ts">
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import { useTelegram } from '~/common/lib/useTelegram';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';

  function validate(form: typeof state) {
    const errors: { name: string; message: string }[] = [];
    if (!form.name.trim()) errors.push({ name: 'name', message: 'Введите имя' });
    if (!/^\+?\d{10,15}$/.test(form.phone)) {
      errors.push({ name: 'phone', message: 'Введите номер телефона' });
    }
    return errors;
  }

  const state = reactive({
    phone: '',
    name: '',
  });

  const { fetchForCallData } = useTelegram();

  const btnText = ref('Отправить заявку');

  function completeRequest() {
    btnText.value = 'Заявка отправлена';
    setTimeout(() => {
      btnText.value = 'Отправить заявку';
    }, 2000);
  }

  const pending = ref(false);

  async function sendRequest() {
    pending.value = true;
    const { name, phone } = state;
    try {
      await fetchForCallData(phone, name, null);
      pending.value = false;
      state.name = '';
      state.phone = '';
    } catch (e) {
      console.log(e);
    }

    completeRequest();
  }
</script>

<template>
  <div class="wrapper">
    <div class="form block">
      <UForm :validate="validate" :state="state" class="form__body" @submit="sendRequest">
        <h3 class="form__title">Служба бронирования</h3>
        <p class="form__info">
          Мы берем на себя все вопросы по организации вашего отдыха. Оставьте заявку и мы расскажем
          о всех доступных предложених и подберем самое лучшее для Вас.
        </p>
        <UFormField name="name" label="Как вас зовут?" required class="mb-4">
          <UInput v-model="state.name" class="w-full" />
        </UFormField>
        <PhoneInput v-model="state.phone" name="phone" class="mb-4" />
        <BtnPrimary type="submit" block :loading="pending">{{ btnText }}</BtnPrimary>
      </UForm>
      <NuxtImg src="/main-page/submit.webp" class="form__img object-cover" alt="" />
    </div>
  </div>
</template>

<style scoped lang="scss">
  .form {
    margin-top: 48px;
    display: grid;
    grid-template-columns: 1fr 1.2fr;
    gap: 64px;

    &__title {
      font-size: 24px;
      margin-bottom: 16px;
    }
    &__info {
      margin-bottom: 32px;
    }

    &__img {
      border-radius: 12px;
      height: 350px;
    }

    @media screen and (max-width: 800px) {
      grid-template-columns: 1fr;

      margin-top: 32px !important;
      gap: 16px;

      &__body {
        max-width: 500px;
      }
      &__img {
        display: none;
      }
    }
  }
</style>