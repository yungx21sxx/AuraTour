<script setup lang="ts">
import { reactive, ref } from 'vue'
import { apiFetch } from '~/common/api/client'
import BtnPrimary from '~/common/ui/base/BtnPrimary.vue'
import VTitle from '~/common/ui/base/VTitle.vue'
import AddressIcon from '~/common/ui/icons/contacts/AddressIcon.vue'
import MailIcon from '~/common/ui/icons/contacts/MailIcon.vue'
import PhoneIcon from '~/common/ui/icons/contacts/PhoneIcon.vue'
import TelegaIcon from '~/common/ui/icons/contacts/TelegaIcon.vue'
import WhatsIcon from '~/common/ui/icons/contacts/WhatsIcon.vue'
import PhoneInput from '~/common/ui/inputs/PhoneInput.vue'

const inputUi = {
  root: 'w-full',
  base: 'h-11 w-full rounded-xl bg-white text-sm ring-neutral-300 placeholder:text-secondary-400 focus-visible:ring-primary-700'
}

const toast = useToast()
const isLoading = ref(false)
function validate(form: typeof state) {
  const errors: { name: string, message: string }[] = []
  if (!form.name.trim())
    errors.push({ name: 'name', message: 'Введите имя' })
  if (!/^\+?\d{10,15}$/.test(form.phone)) {
    errors.push({ name: 'phone', message: 'Введите номер телефона' })
  }
  if (!form.consent) {
    errors.push({ name: 'consent', message: 'Необходимо согласие на обработку данных' })
  }
  return errors
}

const state = reactive({
  name: '',
  phone: '',
  question: '',
  consent: false
})

async function submit() {
  isLoading.value = true

  try {
    await apiFetch('/api/telegram/callback-submit', {
      method: 'POST',
      body: {
        phone: state.phone,
        name: state.name.trim(),
        question: state.question
      }
    })
    toast.add({ title: 'Заявка успешно отправлена!', color: 'success', duration: 4000 })
    state.name = ''
    state.phone = ''
    state.question = ''
    state.consent = false
  } catch {
    toast.add({ title: 'Не удалось отправить заявку', color: 'error', duration: 4000 })
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <section class="text-secondary-900">
    <div class="grid items-start gap-8 lg:grid-cols-2 lg:gap-12">
      <div>
        <VTitle
          title="Служба бронирования"
          text="Расскажем о предложениях и подберём жильё под ваш отдых"
          align="left"
          font-size="xl"
        />

        <ul class="m-0 flex list-none flex-col gap-6 p-0">
          <li class="flex gap-4">
            <PhoneIcon class="h-11 w-11 shrink-0 text-primary-700" />
            <div>
              <p class="m-0 text-sm text-secondary-500">
                Телефон
              </p>
              <NuxtLink
                external
                href="tel:+79409976702"
                class="mt-1 block text-xl font-semibold text-secondary-900 no-underline hover:text-primary-700"
              >
                +7 (940) 997-67-02
              </NuxtLink>
              <div class="mt-3 flex flex-wrap gap-2">
                <a
                  target="_blank"
                  rel="noopener"
                  href="https://wa.me/79409976702"
                  class="inline-flex items-center gap-2 rounded-full border border-neutral-300 px-3 py-1.5 text-sm font-medium text-primary-700 no-underline hover:bg-primary-50"
                >
                  <WhatsIcon class="h-4 w-4" />
                  WhatsApp
                </a>
                <a
                  target="_blank"
                  rel="noopener"
                  href="https://t.me/Laura555auratur"
                  class="inline-flex items-center gap-2 rounded-full border border-neutral-300 px-3 py-1.5 text-sm font-medium text-primary-700 no-underline hover:bg-primary-50"
                >
                  <TelegaIcon class="h-4 w-4" />
                  Telegram
                </a>
              </div>
            </div>
          </li>
          <li class="flex gap-4">
            <AddressIcon class="h-11 w-11 shrink-0 text-primary-700" />
            <div>
              <p class="m-0 text-sm text-secondary-500">
                Адрес
              </p>
              <p class="m-0 mt-1 text-lg font-semibold">
                г. Гудаута, Очамчирская 89
              </p>
            </div>
          </li>
          <li class="flex gap-4">
            <MailIcon class="h-11 w-11 shrink-0 text-primary-700" />
            <div>
              <p class="m-0 text-sm text-secondary-500">
                Почта
              </p>
              <NuxtLink
                to="mailto:lana.2015lana@mail.ru"
                external
                class="mt-1 block text-lg font-semibold text-secondary-900 no-underline hover:text-primary-700"
              >
                lana.2015lana@mail.ru
              </NuxtLink>
            </div>
          </li>
        </ul>
      </div>

      <div class="rounded-3xl bg-neutral-50 px-6 py-7 md:px-8 md:py-8">
        <h3 class="m-0 text-2xl font-semibold tracking-tight">
          Оставить заявку
        </h3>
        <p class="mt-2 text-sm leading-relaxed text-secondary-500">
          Перезвоним в течение 15 минут
        </p>

        <UForm :validate="validate" :state="state" class="mt-6 space-y-4" @submit="submit">
          <UFormField name="name" label="Ваше имя" required>
            <UInput v-model="state.name" autocomplete="name" placeholder="Как к вам обращаться" :ui="inputUi" />
          </UFormField>
          <div class="[&_[data-slot=root]]:w-full [&_input]:h-11 [&_input]:rounded-xl [&_input]:bg-white [&_input]:ring-neutral-300">
            <PhoneInput v-model="state.phone" name="phone" label="Телефон" />
          </div>
          <UFormField name="question" label="Пожелания">
            <UTextarea
              v-model="state.question"
              :rows="3"
              autoresize
              placeholder="Даты, город, сколько человек"
              :ui="{ root: 'w-full', base: 'w-full rounded-xl bg-white ring-neutral-300 placeholder:text-secondary-400 focus-visible:ring-primary-700' }"
            />
          </UFormField>

          <UFormField name="consent">
            <UCheckbox v-model="state.consent">
              <template #label>
                <span class="text-sm leading-snug text-secondary-500">
                  Соглашаюсь на
                  <NuxtLink to="/obrabotka-personalnyh-dannyh" class="text-primary-700">
                    обработку персональных данных
                  </NuxtLink>
                </span>
              </template>
            </UCheckbox>
          </UFormField>

          <BtnPrimary :loading="isLoading" type="submit" block class="rounded-full">
            Отправить заявку
          </BtnPrimary>
          <p class="m-0 text-center text-xs leading-relaxed text-secondary-500">
            Отправляя заявку, вы соглашаетесь с
            <NuxtLink to="/polzovatelskoe-soglashenie" class="text-primary-700">
              пользовательским соглашением
            </NuxtLink>
          </p>
        </UForm>
      </div>
    </div>
  </section>
</template>
