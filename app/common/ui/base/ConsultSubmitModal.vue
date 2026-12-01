<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
    import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
    import { useTelegram } from '~/common/lib/useTelegram';
  import PhoneInput from '../inputs/PhoneInput.vue';

  const isOpen = defineModel<boolean>();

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
      isOpen.value = false;
    }, 1000);
  }

  const pending = ref(false);
  async function sendRequest() {
    pending.value = true;
    const { phone, name } = state;
    try {
      await fetchForCallData(phone, name, null);
      pending.value = false;
      state.phone = '';
      state.name = '';
    } catch (e) {
      console.log(e);
    } finally {
      completeRequest();
    }
  }
</script>

<template>
  <AppModal v-model:open="isOpen" title="Служба бронирования" modal-class="max-w-[650px]">
        <UForm :validate="validate" :state="state" class="form__body space-y-4" @submit="sendRequest">
          <p class="mb-6">
            Мы берем на себя все вопросы по организации вашего отдыха. Оставьте заявку и мы
            расскажем о всех доступных предложених и подберем самое лучшее для Вас.
          </p>
          <UFormField name="name" label="Как вас зовут?" required>
            <UInput v-model="state.name" class="w-full" />
          </UFormField>
          <PhoneInput v-model="state.phone" name="phone" />
          <BtnPrimary type="submit" block :loading="pending">{{ btnText }}</BtnPrimary>
        </UForm>
        <h2 class="mb-4 mt-8">Контакты</h2>
        <NuxtLink class="contact" to="tel:/+79409976702">
          <UIcon name="i-lucide-phone" class="size-[22px] contact__icon text-primary-700" />
          <div class="contact__body">
            <div class="contact__desc">Служба поддержки</div>
            <div class="contact__text">+7 (940) 997-67-02</div>
          </div>
        </NuxtLink>
        <NuxtLink class="contact">
          <UIcon name="i-lucide-map-pin" class="size-[22px] contact__icon text-primary-700" />
          <div class="contact__body">
            <div class="contact__desc">Адрес</div>
            <div class="contact__text">г. Гудаута, Очамчирская 90</div>
          </div>
        </NuxtLink>
  </AppModal>
</template>

<style scoped lang="scss">
  p {
    color: #6a6d81;
  }

  .contact {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
    color: #111016ff;

    &__desc {
      font-size: 12px;
      color: #6a6d81;
    }
  }
</style>