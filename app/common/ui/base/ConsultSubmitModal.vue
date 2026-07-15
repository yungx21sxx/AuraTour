<script setup lang="ts">
  import { mdiClose, mdiMapMarkerOutline, mdiPhoneOutline } from '@mdi/js';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import { useTelegram } from '~/common/lib/useTelegram';
  import PhoneInput from '../inputs/PhoneInput.vue';

  const isOpen = defineModel<boolean>();
  const { isMobile } = useDevice();

  const formDataDefault = {
    phone: '',
    name: '',
  };

  const { fetchForCallData } = useTelegram();

  const btnText = ref('Отправить заявку');

  let formDataRequest = reactive(formDataDefault);
  function completeRequest() {
    btnText.value = 'Заявка отправлена';
    setTimeout(() => {
      isOpen.value = false;
    }, 1000);
  }

  const form = ref();
  const pending = ref(false);
  async function sendRequest() {
    pending.value = true;
    const { valid } = await form.value.validate();
    if (!valid) return;
    const { phone, name } = formDataRequest;
    try {
      await fetchForCallData(phone, name, null);
      pending.value = false;
      formDataRequest = {
        phone: '',
        name: '',
      };
    } catch (e) {
      console.log(e);
    } finally {
      completeRequest();
    }
  }

  const phone = ref('');

  watch(phone, (value) => {
    formDataRequest.phone = value;
  });
</script>

<template>
  <v-dialog v-model="isOpen" :max-width="650" :fullscreen="isMobile">
    <v-card>
      <v-toolbar color="#fff">
        <v-btn :icon="mdiClose" @click="isOpen = false" />
        <v-toolbar-title>Служба бронирования</v-toolbar-title>
      </v-toolbar>

      <v-card-item>
        <v-form ref="form" class="form__body" @submit.prevent="sendRequest">
          <p class="mb-6">
            Мы берем на себя все вопросы по организации вашего отдыха. Оставьте заявку и мы
            расскажем о всех доступных предложених и подберем самое лучшее для Вас.
          </p>
          <v-text-field
            v-model="formDataRequest.name"
            variant="outlined"
            required
            :rules="[(v: string) => !!v || 'Введите имя']"
            label="Как вас зовут?"
          />
          <PhoneInput
            v-model="phone"
            variant="outlined"
            required
            :rules="[(v: string) => !!v || 'Введите номер']"
          />
          <BtnPrimary type="submit" block :loading="pending">{{ btnText }}</BtnPrimary>
        </v-form>
        <h2 class="mb-4 mt-8">Контакты</h2>
        <NuxtLink class="contact" to="tel:/+79409976702">
          <v-icon class="contact__icon" color="#415F91" :icon="mdiPhoneOutline"></v-icon>
          <div class="contact__body">
            <div class="contact__desc">Служба поддержки</div>
            <div class="contact__text">+7 (940) 997-67-02</div>
          </div>
        </NuxtLink>
        <NuxtLink class="contact">
          <v-icon class="contact__icon" color="#415F91" :icon="mdiMapMarkerOutline"></v-icon>
          <div class="contact__body">
            <div class="contact__desc">Адрес</div>
            <div class="contact__text">г. Гудаута, Очамчирская 90</div>
          </div>
        </NuxtLink>
      </v-card-item>
    </v-card>
  </v-dialog>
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
