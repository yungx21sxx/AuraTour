<script setup lang="ts">
  import { mdiCheckCircle } from '@mdi/js';
  import { ref } from 'vue';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';
  import AddressIcon from '~/common/ui/icons/contacts/AddressIcon.vue';
  import MailIcon from '~/common/ui/icons/contacts/MailIcon.vue';
  import PhoneIcon from '~/common/ui/icons/contacts/PhoneIcon.vue';
  import TelegaIcon from '~/common/ui/icons/contacts/TelegaIcon.vue';
  import WhatsIcon from '~/common/ui/icons/contacts/WhatsIcon.vue';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import VTitle from '~/common/ui/base/VTitle.vue';

  const snackbar = ref(false);
  const rule = [(v: string) => !!v || 'Поле обязательно для заполнения'];
  const formRef = ref();
  const isLoading = ref(false);
  const personalDataConsent = ref(false);
  const personalDataConsentRules = [(v: boolean) => v || 'Необходимо согласие на обработку данных'];

  const formData = ref({
    name: '',
    phone: '',
    question: '',
  });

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

    try {
      await $fetch('/api/telegram/callback-submit', {
        method: 'POST',
        body: {
          phone: String(formData.value.phone || ''),
          name: String(formData.value.name || ''),
          question: String(formData.value.question || ''),
        },
      });
      snackbar.value = true;
      // Reset form after successful submission
      formData.value = { name: '', phone: '', question: '' };
      personalDataConsent.value = false;
    } catch {
      alert('Произошла ошибка при отправке!');
    } finally {
      isLoading.value = false;
    }
  };
</script>

<template>
  <v-snackbar v-model="snackbar" color="success" timeout="4000" location="top">
    <div class="flex items-center gap-2">
      <v-icon :icom="mdiCheckCircle" />
      <span>Заявка успешно отправлена!</span>
    </div>

    <template #actions>
      <v-btn color="white" variant="text" @click="snackbar = false">Закрыть</v-btn>
    </template>
  </v-snackbar>

  <section class="text-md3-onSurface">
    <div class="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
      <section class="space-y-7">
        <header class="space-y-2">
          <VTitle
            title="Служба бронирования"
            text="Расскажем о всех доступных предложениях и подберем самое лучшее для вашего идеального отдыха"
            align="left"
            font-size="md"
          />
        </header>

        <ul class="space-y-4 list-none">
          <li
            class="rounded-2xl border border-md3-outlineVariant bg-md3-surface px-4 py-4 md:px-5 md:py-5"
          >
            <div class="flex gap-4">
              <div
                class="flex h-12 w-12 items-center justify-center rounded-xl bg-md3-surfaceContainer"
              >
                <PhoneIcon class="h-6 w-6 text-md3-primary" />
              </div>
              <div class="space-y-2">
                <div class="text-xs mb-2 font-semibold uppercase tracking-wide text-md3-primary/90">
                  Телефон
                </div>
                <NuxtLink
                  external
                  target="_blank"
                  href="tel://+79409976702"
                  class="text-lg font-medium text-md3-onSurface transition-colors hover:text-md3-primary"
                >
                  +7 (940) 997-67-02
                </NuxtLink>

                <div class="flex flex-wrap gap-2 pt-1">
                  <a
                    target="_blank"
                    rel="noopener"
                    href="https://wa.me/79409976702"
                    class="inline-flex items-center gap-2 rounded-full border border-md3-outlineVariant px-3 py-1 text-xs font-semibold text-md3-primary transition-colors hover:bg-md3-primaryContainer/40 md:text-sm"
                  >
                    <WhatsIcon class="h-4 w-4" />
                    <span>WhatsApp</span>
                  </a>

                  <a
                    target="_blank"
                    rel="noopener"
                    href="https://t.me/Laura555auratur"
                    class="inline-flex items-center gap-2 rounded-full border border-md3-outlineVariant px-3 py-1 text-xs font-semibold text-md3-primary transition-colors hover:bg-md3-primaryContainer/40 md:text-sm"
                  >
                    <TelegaIcon class="h-4 w-4" />
                    <span>Telegram</span>
                  </a>
                </div>
              </div>
            </div>
          </li>

          <li
            class="rounded-2xl border border-md3-outlineVariant bg-md3-surface px-4 py-4 md:px-5 md:py-5"
          >
            <div class="flex gap-4">
              <div
                class="flex h-12 w-12 items-center justify-center rounded-xl bg-md3-surfaceContainer"
              >
                <AddressIcon class="h-6 w-6 text-md3-primary" />
              </div>
              <div class="space-y-2">
                <div class="text-xs mb-2 font-semibold uppercase tracking-wide text-md3-primary/90">
                  Адрес
                </div>
                <div
                  class="text-lg font-medium text-md3-onSurface transition-colors hover:text-md3-primary"
                >
                  г. Гудаута, Очамчирская 89
                </div>
              </div>
            </div>
          </li>

          <li
            class="rounded-2xl border border-md3-outlineVariant bg-md3-surface px-4 py-4 md:px-5 md:py-5"
          >
            <div class="flex gap-4">
              <div
                class="flex h-12 w-12 items-center justify-center rounded-xl bg-md3-surfaceContainer"
              >
                <MailIcon class="h-6 w-6 text-md3-primary" />
              </div>
              <div class="space-y-2">
                <div class="text-xs mb-2 font-semibold uppercase tracking-wide text-md3-primary/90">
                  Почта
                </div>
                <NuxtLink
                  to="mailto:lana.2015lana@mail.ru"
                  external
                  target="_blank"
                  class="text-lg font-medium text-md3-onSurface transition-colors hover:text-md3-primary"
                >
                  lana.2015lana@mail.ru
                </NuxtLink>
              </div>
            </div>
          </li>
        </ul>
      </section>

      <section class="rounded-2xl border border-md3-outlineVariant bg-md3-surface px-6 py-8">
        <header class="space-y-2 text-center">
          <h3 class="text-xl font-semibold text-md3-onSurface md:text-2xl">Оставить заявку</h3>
          <p class="text-sm text-md3-onSurfaceVariant md:text-base">
            Мы свяжемся с вами в течение 15 минут
          </p>
        </header>

        <div class="mt-6 space-y-4 md:mt-7">
          <v-form ref="formRef" @submit.prevent="submit">
            <v-text-field
              v-model="formData.name"
              :rules="rule"
              variant="outlined"
              label="Ваше имя"
            />
            <PhoneInput
              v-model="formData.phone"
              label="Номер телефона"
              :rules="rule"
              variant="outlined"
            />
            <v-textarea
              v-model="formData.question"
              label="Пожелания (необязательно)"
              variant="outlined"
              rows="3"
              auto-grow
            />

            <v-checkbox
              v-model="personalDataConsent"
              :rules="personalDataConsentRules"
              color="primary"
              hide-details="auto"
              class="mt-2"
            >
              <template #label>
                <span class="text-sm text-md3-onSurfaceVariant">
                  Я соглашаюсь с
                  <NuxtLink to="/obrabotka-personalnyh-dannyh" class="ml-1">
                    обработкой персональных данных
                  </NuxtLink>
                </span>
              </template>
            </v-checkbox>

            <BtnPrimary :loading="isLoading" type="submit" block>Отправить заявку</BtnPrimary>
            <p class="text-[14px] text-md3-onSurfaceVariant text-center mt-6">
              Отправляя заявку на бронирование, вы соглашаетесь c
              <NuxtLink to="/obrabotka-personalnyh-dannyh">обработкой персональных данных</NuxtLink>
              и
              <NuxtLink to="/polzovatelskoe-soglashenie"
                >условиями пользовательских соглашений</NuxtLink
              >
            </p>
          </v-form>
        </div>
      </section>
    </div>
  </section>
</template>
