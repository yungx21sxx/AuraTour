<script setup lang="ts">
  import {
    mdiAccountOutline,
    mdiBabyCarriage,
    mdiCardAccountDetailsOutline,
    mdiCarOutline,
    mdiEmailOutline,
    mdiEarth,
    mdiInformationOutline,
    mdiTranslate,
  } from '@mdi/js';
  import type {
    AleanTouristDocumentType,
    AleanTourOrderTourist,
  } from '#shared/types/dto/alean-tour-order.dto';
  import { getWordWithProperEnding } from '#shared/utils/wordForms';
  import { storeToRefs } from 'pinia';
  import { transliterateRu, useTourOrderStore } from '~/modules/Listing/features/tour-booking';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';

  const emit = defineEmits<{
    back: [];
    submit: [];
  }>();

  const orderStore = useTourOrderStore();
  const { order, personalDataConsent, submitting, submitError } = storeToRefs(orderStore);
  const formRef = ref<{ validate: () => Promise<{ valid: boolean }> } | null>(null);
  const latinEdited = ref<Record<string, boolean>>({});

  const genderItems = [
    { title: 'Мужской', value: 'MALE' },
    { title: 'Женский', value: 'FEMALE' },
  ];
  const adultDocumentItems = [
    { title: 'Паспорт РФ', value: 'PASSPORT' },
    { title: 'Загранпаспорт', value: 'FOREIGN_PASSPORT' },
  ];
  const childDocumentItems = [
    { title: 'Свидетельство о рождении', value: 'BIRTH_CERTIFICATE' },
    { title: 'Паспорт РФ', value: 'PASSPORT' },
    { title: 'Загранпаспорт', value: 'FOREIGN_PASSPORT' },
  ];

  const rules = {
    required: (value: unknown) => {
      if (typeof value === 'string') {
        return Boolean(value.trim()) || 'Заполните поле';
      }

      return value != null || 'Заполните поле';
    },
    email: (value: string) => /.+@.+\..+/.test(value) || 'Введите email',
    date: (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) || 'Укажите дату',
    passportRu: (value: string) =>
      /^\d{10}$/.test((value ?? '').replace(/\D/g, '')) || 'Серия и номер: 10 цифр',
    birthCertificate: (value: string) =>
      /^[IVX]{2}[А-Я]{2}\d{6}$/.test((value ?? '').replace(/[-\s]/g, '')) ||
      'Формат: IV-АА123456 (в Алеан без дефиса: IVАА123456)',
    consent: (value: boolean) => value || 'Нужно согласие на обработку данных',
  };

  const birthCertificateMask = {
    mask: 'RR-CC######',
    tokens: {
      R: {
        pattern: /[IVXivx]/,
        convert: (char: string) => char.toUpperCase(),
      },
      C: {
        pattern: /[А-Яа-яЁё]/,
        convert: (char: string) => char.toUpperCase().replace('Ё', 'Е'),
      },
    },
  };

  function documentItems(tourist: AleanTourOrderTourist) {
    return tourist.kind === 'child' ? childDocumentItems : adultDocumentItems;
  }

  function setPassportRu(tourist: AleanTourOrderTourist, value: string) {
    orderStore.patchTourist(tourist.touristId, {
      document: {
        ...tourist.document,
        number: (value ?? '').replace(/\D/g, '').slice(0, 10),
      },
    });
  }

  function setBirthCertificate(tourist: AleanTourOrderTourist, value: string) {
    orderStore.patchTourist(tourist.touristId, {
      document: {
        ...tourist.document,
        number: String(value ?? '').replace(/[-\s]/g, ''),
      },
    });
  }

  function setDocumentType(tourist: AleanTourOrderTourist, type: AleanTouristDocumentType) {
    orderStore.patchTourist(tourist.touristId, {
      document: { ...tourist.document, type, number: '' },
    });
  }

  function setCustomerPhone(touristId: string, value: string) {
    orderStore.patchContact({ phone: value });
    orderStore.patchTourist(touristId, { phone: value });
  }

  function latinKey(touristId: string, field: 'last' | 'first' | 'middle') {
    return `${touristId}:${field}`;
  }

  function touristTitle(tourist: AleanTourOrderTourist, index: number) {
    if (tourist.kind === 'child' && tourist.childAge != null) {
      return `Ребёнок, ${getWordWithProperEnding(tourist.childAge, 'год')}`;
    }

    return index === 0 ? 'Взрослый, заказчик' : `Взрослый ${index + 1}`;
  }

  function touristIcon(tourist: AleanTourOrderTourist) {
    return tourist.kind === 'child' ? mdiBabyCarriage : mdiAccountOutline;
  }

  function setRuName(
    tourist: AleanTourOrderTourist,
    field: 'lastName' | 'firstName' | 'middleName',
    latinField: 'lastNameLat' | 'firstNameLat' | 'middleNameLat',
    latin: 'last' | 'first' | 'middle',
    value: string,
  ) {
    const patch: Partial<AleanTourOrderTourist> = { [field]: value };

    if (!latinEdited.value[latinKey(tourist.touristId, latin)]) {
      patch[latinField] = transliterateRu(value);
    }

    orderStore.patchTourist(tourist.touristId, patch);
  }

  function setLatinName(
    tourist: AleanTourOrderTourist,
    field: 'lastNameLat' | 'firstNameLat' | 'middleNameLat',
    latin: 'last' | 'first' | 'middle',
    value: string,
  ) {
    latinEdited.value[latinKey(tourist.touristId, latin)] = true;
    orderStore.patchTourist(tourist.touristId, { [field]: value });
  }

  async function submit() {
    const result = await formRef.value?.validate();

    if (!result?.valid) {
      return;
    }

    emit('submit');
  }
</script>

<template>
  <div v-if="!order" class="mt-5 text-[15px] text-md3-onSurfaceVariant">
    Сначала выберите тариф
  </div>
  <v-form v-else ref="formRef" class="mt-6 flex flex-col gap-8" @submit.prevent="submit">
    <div
      v-for="(tourist, index) in order.tourists"
      :key="tourist.touristId"
      class="flex flex-col gap-5"
    >
      <div class="flex items-center gap-3 mb-2">
        <v-icon class="text-md3-primary" :icon="touristIcon(tourist)" size="24" />
        <div class="min-w-0">
          <h2 class="m-0 text-lg font-semibold text-md3-onSurface">
            {{ touristTitle(tourist, index) }}
          </h2>
          <p class="mb-0 mt-0.5 text-sm text-md3-onSurfaceVariant">
            Данные как в документе для бронирования
          </p>
        </div>
      </div>

      <section v-if="index === 0" class="flex flex-col gap-3">
        <div class="flex items-center gap-2">
          <v-icon class="text-md3-primary" :icon="mdiEmailOutline" size="20" />
          <h3 class="m-0 text-sm font-semibold text-md3-onSurface">Контакты заказчика</h3>
        </div>
        <div class="grid gap-3 sm:grid-cols-2 sm:gap-4">
          <v-text-field
            :model-value="order.contact.email"
            label="Email"
            type="email"
            variant="outlined"
            density="comfortable"
            persistent-hint
            :rules="[rules.required, rules.email]"
            @update:model-value="orderStore.patchContact({ email: String($event ?? '') })"
          />
          <PhoneInput
            :model-value="order.contact.phone"
            label="Телефон"
            variant="outlined"
            density="comfortable"
            :rules="[rules.required]"
            @update:model-value="setCustomerPhone(tourist.touristId, String($event ?? ''))"
          />
        </div>
      </section>

      <section class="flex flex-col gap-3">
        <div class="flex items-center gap-2">
          <v-icon class="text-md3-primary" :icon="mdiAccountOutline" size="20" />
          <h3 class="m-0 text-sm font-semibold text-md3-onSurface">ФИО и персональные данные</h3>
        </div>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
          <v-text-field
            :model-value="tourist.lastName"
            label="Фамилия"
            variant="outlined"
            density="comfortable"
            :rules="[rules.required]"
            @update:model-value="
              setRuName(tourist, 'lastName', 'lastNameLat', 'last', String($event ?? ''))
            "
          />
          <v-text-field
            :model-value="tourist.firstName"
            label="Имя"
            variant="outlined"
            density="comfortable"
            :rules="[rules.required]"
            @update:model-value="
              setRuName(tourist, 'firstName', 'firstNameLat', 'first', String($event ?? ''))
            "
          />
          <v-text-field
            class="sm:col-span-2 lg:col-span-1"
            :model-value="tourist.middleName"
            label="Отчество"
            variant="outlined"
            density="comfortable"
            @update:model-value="
              setRuName(tourist, 'middleName', 'middleNameLat', 'middle', String($event ?? ''))
            "
          />
          <v-text-field
            :model-value="tourist.birthday"
            label="Дата рождения"
            type="date"
            variant="outlined"
            density="comfortable"
            :rules="[rules.date]"
            @update:model-value="
              orderStore.patchTourist(tourist.touristId, { birthday: String($event ?? '') })
            "
          />
          <v-select
            :model-value="tourist.gender"
            label="Пол"
            :items="genderItems"
            variant="outlined"
            density="comfortable"
            :rules="[rules.required]"
            @update:model-value="orderStore.patchTourist(tourist.touristId, { gender: $event })"
          />
          <PhoneInput
            v-if="index > 0"
            :model-value="tourist.phone"
            :label="tourist.kind === 'child' ? 'Телефон родителя' : 'Телефон'"
            variant="outlined"
            density="comfortable"
            :rules="[rules.required]"
            @update:model-value="
              orderStore.patchTourist(tourist.touristId, { phone: String($event ?? '') })
            "
          />
        </div>
      </section>

      <section class="flex flex-col gap-3">
        <div class="flex items-center gap-2">
          <v-icon class="text-md3-primary" :icon="mdiTranslate" size="20" />
          <h3 class="m-0 text-sm font-semibold text-md3-onSurface">ФИО латиницей</h3>
        </div>
        <p class="mb-0 flex items-start gap-2 text-sm text-md3-onSurfaceVariant">
          <v-icon class="mt-0.5 shrink-0 text-md3-primary" :icon="mdiInformationOutline" size="18" />
          <span>Латиница подставляется из русских полей — при необходимости поправьте вручную.</span>
        </p>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
          <v-text-field
            :model-value="tourist.lastNameLat"
            label="Фамилия латиницей"
            variant="outlined"
            density="comfortable"
            :rules="[rules.required]"
            @update:model-value="setLatinName(tourist, 'lastNameLat', 'last', String($event ?? ''))"
          />
          <v-text-field
            :model-value="tourist.firstNameLat"
            label="Имя латиницей"
            variant="outlined"
            density="comfortable"
            :rules="[rules.required]"
            @update:model-value="
              setLatinName(tourist, 'firstNameLat', 'first', String($event ?? ''))
            "
          />
          <v-text-field
            class="sm:col-span-2 lg:col-span-1"
            :model-value="tourist.middleNameLat"
            label="Отчество латиницей"
            variant="outlined"
            density="comfortable"
            @update:model-value="
              setLatinName(tourist, 'middleNameLat', 'middle', String($event ?? ''))
            "
          />
        </div>
      </section>

      <section class="flex flex-col gap-3">
        <div class="flex items-center gap-2">
          <v-icon class="text-md3-primary" :icon="mdiCardAccountDetailsOutline" size="20" />
          <h3 class="m-0 text-sm font-semibold text-md3-onSurface">Документ</h3>
        </div>
        <div class="grid gap-3 sm:grid-cols-2 sm:gap-4">
          <v-select
            :model-value="tourist.document.type"
            label="Тип документа"
            :items="documentItems(tourist)"
            variant="outlined"
            density="comfortable"
            :rules="[rules.required]"
            @update:model-value="setDocumentType(tourist, $event)"
          />
          <v-mask-input
            v-if="tourist.document.type === 'PASSPORT'"
            :model-value="tourist.document.number"
            mask="#### ######"
            label="Серия и номер"
            placeholder="0000 000000"
            variant="outlined"
            density="comfortable"
            :rules="[rules.passportRu]"
            @update:model-value="setPassportRu(tourist, String($event ?? ''))"
          />
          <v-mask-input
            v-else-if="tourist.document.type === 'BIRTH_CERTIFICATE'"
            :model-value="tourist.document.number"
            :mask="birthCertificateMask"
            label="Серия и номер свидетельства"
            placeholder="IV-АА123456"
            persistent-hint
            variant="outlined"
            density="comfortable"
            :rules="[rules.birthCertificate]"
            @update:model-value="setBirthCertificate(tourist, String($event ?? ''))"
          />
          <v-text-field
            v-else
            :model-value="tourist.document.number"
            label="Номер документа"
            variant="outlined"
            density="comfortable"
            :rules="[rules.required]"
            @update:model-value="
              orderStore.patchTourist(tourist.touristId, {
                document: { ...tourist.document, number: String($event ?? '') },
              })
            "
          />
          <v-text-field
            :model-value="tourist.document.issuedAt"
            label="Дата выдачи"
            type="date"
            variant="outlined"
            density="comfortable"
            :rules="[rules.date]"
            @update:model-value="
              orderStore.patchTourist(tourist.touristId, {
                document: { ...tourist.document, issuedAt: String($event ?? '') },
              })
            "
          />
          <v-text-field
            :model-value="tourist.document.country"
            label="Страна документа"
            variant="outlined"
            density="comfortable"
            :prepend-inner-icon="mdiEarth"
            :rules="[rules.required]"
            @update:model-value="
              orderStore.patchTourist(tourist.touristId, {
                document: { ...tourist.document, country: String($event ?? '') },
              })
            "
          />
        </div>
      </section>
    </div>

    <section v-if="order.package.transfer" class="flex flex-col gap-3">
      <div class="flex items-center gap-3">
        <v-icon class="text-md3-primary" :icon="mdiCarOutline" size="24" />
        <div class="min-w-0">
          <h2 class="m-0 text-lg font-semibold text-md3-onSurface">Трансфер</h2>
          <p class="mb-0 mt-0.5 text-sm text-md3-onSurfaceVariant">
            {{ order.package.transfer.name }} · телефон для встречи, табличка и комментарий
          </p>
        </div>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 sm:gap-4">
        <PhoneInput
          :model-value="order.package.transfer.forConnect"
          label="Телефон для встречи"
          variant="outlined"
          density="comfortable"
          :rules="[rules.required]"
          @update:model-value="orderStore.patchTransfer({ forConnect: String($event ?? '') })"
        />
        <v-text-field
          :model-value="order.package.transfer.nameBoard"
          label="Табличка"
          variant="outlined"
          density="comfortable"
          :rules="[rules.required]"
          @update:model-value="orderStore.patchTransfer({ nameBoard: String($event ?? '') })"
        />
        <v-textarea
          class="sm:col-span-2"
          :model-value="order.package.transfer.wishes ?? ''"
          label="Комментарий к трансферу"
          placeholder="Например: детское кресло"
          variant="outlined"
          density="comfortable"
          rows="2"
          auto-grow
          @update:model-value="orderStore.patchTransfer({ wishes: String($event ?? '') })"
        />
      </div>
    </section>

    <v-checkbox
      v-model="personalDataConsent"
      color="primary"
      :rules="[rules.consent]"
      hide-details="auto"
    >
      <template #label>
        <span class="text-sm text-md3-onSurfaceVariant">
          Согласен с
          <NuxtLink to="/obrabotka-personalnyh-dannyh" class="text-md3-primary">
            обработкой персональных данных
          </NuxtLink>
        </span>
      </template>
    </v-checkbox>

    <v-alert v-if="submitError" type="error" variant="tonal" rounded="lg">
      {{ submitError }}
    </v-alert>

    <div class="flex flex-wrap items-center gap-3">
      <v-btn variant="outlined" :disabled="submitting" @click="emit('back')">Назад</v-btn>
      <v-btn color="primary" type="submit" :loading="submitting">Отправить заявку</v-btn>
    </div>
  </v-form>
</template>
