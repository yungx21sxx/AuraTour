<script setup lang="ts">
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
  const latinEdited = ref<Record<string, boolean>>({});
  const controlUi = {
    root: 'w-full',
    base: 'h-11 w-full rounded-xl! bg-white px-3.5 text-sm text-secondary-900 shadow-none ring-1! ring-neutral-300! outline-none! focus-visible:ring-2! focus-visible:ring-primary-700! focus-visible:outline-none!',
  };
  const areaUi = {
    root: 'w-full',
    base: 'min-h-20 w-full rounded-xl! bg-white px-3.5 py-3 text-sm text-secondary-900 shadow-none ring-1! ring-neutral-300! outline-none! placeholder:text-secondary-400 focus-visible:ring-2! focus-visible:ring-primary-700! focus-visible:outline-none!',
  };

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

  function validate(form: {
    contact: { email: string; phone: string };
    tourists: Array<{
      lastName: string;
      firstName: string;
      lastNameLat: string;
      firstNameLat: string;
      birthday: string;
      gender: string | null;
      phone: string;
      document: { type: string; number: string | null; issuedAt: string; country: string };
    }>;
    package: { transfer: { forConnect: string; nameBoard: string } | null };
    personalDataConsent: boolean;
  }) {
    const errors: { name: string; message: string }[] = [];
    const email = form.contact.email.trim();
    if (!email) errors.push({ name: 'contact.email', message: 'Заполните поле' });
    else if (!/.+@.+\..+/.test(email)) errors.push({ name: 'contact.email', message: 'Введите email' });
    if (!form.contact.phone.trim()) errors.push({ name: 'contact.phone', message: 'Заполните поле' });

    form.tourists.forEach((tourist, index) => {
      const prefix = `tourists.${index}`;
      const requiredFields = [
        ['lastName', tourist.lastName],
        ['firstName', tourist.firstName],
        ['lastNameLat', tourist.lastNameLat],
        ['firstNameLat', tourist.firstNameLat],
        ['document.country', tourist.document.country],
      ] as const;
      for (const [field, value] of requiredFields) {
        if (!value?.trim()) errors.push({ name: `${prefix}.${field}`, message: 'Заполните поле' });
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tourist.birthday)) {
        errors.push({ name: `${prefix}.birthday`, message: 'Укажите дату' });
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(tourist.document.issuedAt)) {
        errors.push({ name: `${prefix}.document.issuedAt`, message: 'Укажите дату' });
      }
      if (tourist.gender !== 'MALE' && tourist.gender !== 'FEMALE') {
        errors.push({ name: `${prefix}.gender`, message: 'Заполните поле' });
      }
      if (index > 0 && !tourist.phone.trim()) {
        errors.push({ name: `${prefix}.phone`, message: 'Заполните поле' });
      }

      const number = tourist.document.number ?? '';
      if (tourist.document.type === 'PASSPORT' && !/^\d{10}$/.test(number.replace(/\D/g, ''))) {
        errors.push({ name: `${prefix}.document.number`, message: 'Серия и номер: 10 цифр' });
      } else if (
        tourist.document.type === 'BIRTH_CERTIFICATE' &&
        !/^[IVX]{2}[А-Я]{2}\d{6}$/.test(number.replace(/[-\s]/g, ''))
      ) {
        errors.push({
          name: `${prefix}.document.number`,
          message: 'Формат: IV-АА123456 (в Алеан без дефиса: IVАА123456)',
        });
      } else if (
        tourist.document.type !== 'PASSPORT' &&
        tourist.document.type !== 'BIRTH_CERTIFICATE' &&
        !number.trim()
      ) {
        errors.push({ name: `${prefix}.document.number`, message: 'Заполните поле' });
      }
    });

    const transfer = form.package.transfer;
    if (transfer) {
      if (!transfer.forConnect.trim()) {
        errors.push({ name: 'package.transfer.forConnect', message: 'Заполните поле' });
      }
      if (!transfer.nameBoard.trim()) {
        errors.push({ name: 'package.transfer.nameBoard', message: 'Заполните поле' });
      }
    }
    if (!form.personalDataConsent) {
      errors.push({ name: 'personalDataConsent', message: 'Нужно согласие на обработку данных' });
    }
    return errors;
  }

  const formState = computed(() => ({
    contact: order.value?.contact ?? { email: '', phone: '' },
    tourists: order.value?.tourists ?? [],
    package: {
      transfer: order.value?.package.transfer ?? null,
    },
    personalDataConsent: personalDataConsent.value,
  }));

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
    return tourist.kind === 'child' ? 'i-lucide-baby' : 'i-lucide-user';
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

  function submit() {
    emit('submit');
  }
</script>

<template>
  <div v-if="!order" class="mt-5 text-[15px] text-secondary-500">
    Сначала выберите тариф
  </div>
  <UForm
    v-else
    :validate="validate"
    :state="formState"
    class="mt-6 flex flex-col gap-8 [&_label]:text-sm [&_label]:font-medium [&_label]:text-secondary-800 [&_input]:h-11! [&_input]:rounded-xl! [&_input]:bg-white! [&_input]:text-sm! [&_input]:text-secondary-900! [&_input]:shadow-none! [&_input]:ring-1! [&_input]:ring-neutral-300! [&_input]:outline-none! [&_input]:focus-visible:ring-2! [&_input]:focus-visible:ring-primary-700! [&_input]:focus-visible:outline-none!"
    @submit="submit"
  >
    <div
      v-for="(tourist, index) in order.tourists"
      :key="tourist.touristId"
      class="flex flex-col gap-6 sm:rounded-2xl sm:border sm:border-neutral-200 sm:p-5"
    >
      <div class="flex items-center gap-3 mb-2">
        <UIcon :name="touristIcon(tourist)" class="size-6 text-primary-700" />
        <div class="min-w-0">
          <h2 class="m-0 text-lg font-semibold text-secondary-900">
            {{ touristTitle(tourist, index) }}
          </h2>
          <p class="mb-0 mt-0.5 text-sm text-secondary-500">
            Данные как в документе для бронирования
          </p>
        </div>
      </div>

      <section v-if="index === 0" class="flex flex-col gap-3">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-mail" class="size-5 text-primary-700" />
          <h3 class="m-0 text-sm font-semibold text-secondary-900">Контакты заказчика</h3>
        </div>
        <div class="grid gap-3 sm:grid-cols-2 sm:gap-4">
          <UFormField name="contact.email" label="Email" required>
            <UInput
              :model-value="order.contact.email"
              type="email"
              class="w-full"
              @update:model-value="orderStore.patchContact({ email: String($event ?? '') })"
            />
          </UFormField>
          <PhoneInput
            :model-value="order.contact.phone"
            name="contact.phone"
            label="Телефон"
            @update:model-value="setCustomerPhone(tourist.touristId, String($event ?? ''))"
          />
        </div>
      </section>

      <section class="flex flex-col gap-3">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-user" class="size-5 text-primary-700" />
          <h3 class="m-0 text-sm font-semibold text-secondary-900">ФИО и персональные данные</h3>
        </div>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
          <UFormField :name="`tourists.${index}.lastName`" label="Фамилия" required>
            <UInput
              :model-value="tourist.lastName"
              class="w-full"
              @update:model-value="
                setRuName(tourist, 'lastName', 'lastNameLat', 'last', String($event ?? ''))
              "
            />
          </UFormField>
          <UFormField :name="`tourists.${index}.firstName`" label="Имя" required>
            <UInput
              :model-value="tourist.firstName"
              class="w-full"
              @update:model-value="
                setRuName(tourist, 'firstName', 'firstNameLat', 'first', String($event ?? ''))
              "
            />
          </UFormField>
          <UFormField
            :name="`tourists.${index}.middleName`"
            label="Отчество"
            class="sm:col-span-2 lg:col-span-1"
          >
            <UInput
              class="w-full"
              :model-value="tourist.middleName ?? undefined"
              @update:model-value="
                setRuName(tourist, 'middleName', 'middleNameLat', 'middle', String($event ?? ''))
              "
            />
          </UFormField>
          <UFormField :name="`tourists.${index}.birthday`" label="Дата рождения" required>
            <UInput
              :model-value="tourist.birthday"
              type="date"
              class="w-full"
              @update:model-value="
                orderStore.patchTourist(tourist.touristId, { birthday: String($event ?? '') })
              "
            />
          </UFormField>
          <UFormField :name="`tourists.${index}.gender`" label="Пол" required>
            <USelect
              :model-value="tourist.gender ?? undefined"
              :items="genderItems"
              value-key="value"
              label-key="title"
              color="neutral"
              variant="outline"
              size="md"
              :ui="controlUi"
              @update:model-value="
                orderStore.patchTourist(tourist.touristId, {
                  gender: $event === 'MALE' || $event === 'FEMALE' ? $event : null,
                })
              "
            />
          </UFormField>
          <PhoneInput
            v-if="index > 0"
            :model-value="tourist.phone"
            :name="`tourists.${index}.phone`"
            :label="tourist.kind === 'child' ? 'Телефон родителя' : 'Телефон'"
            @update:model-value="
              orderStore.patchTourist(tourist.touristId, { phone: String($event ?? '') })
            "
          />
        </div>
      </section>

      <section class="flex flex-col gap-3">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-languages" class="size-5 text-primary-700" />
          <h3 class="m-0 text-sm font-semibold text-secondary-900">ФИО латиницей</h3>
        </div>
        <p class="mb-0 flex items-start gap-2 text-sm text-secondary-500">
          <UIcon name="i-lucide-info" class="size-[18px] mt-0.5 shrink-0 text-primary-700" />
          <span>Латиница подставляется из русских полей — при необходимости поправьте вручную.</span>
        </p>
        <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
          <UFormField :name="`tourists.${index}.lastNameLat`" label="Фамилия латиницей" required>
            <UInput
              :model-value="tourist.lastNameLat"
              class="w-full"
              @update:model-value="setLatinName(tourist, 'lastNameLat', 'last', String($event ?? ''))"
            />
          </UFormField>
          <UFormField :name="`tourists.${index}.firstNameLat`" label="Имя латиницей" required>
            <UInput
              :model-value="tourist.firstNameLat"
              class="w-full"
              @update:model-value="
                setLatinName(tourist, 'firstNameLat', 'first', String($event ?? ''))
              "
            />
          </UFormField>
          <UFormField
            :name="`tourists.${index}.middleNameLat`"
            label="Отчество латиницей"
            class="sm:col-span-2 lg:col-span-1"
          >
            <UInput
              class="w-full"
              :model-value="tourist.middleNameLat ?? undefined"
              @update:model-value="
                setLatinName(tourist, 'middleNameLat', 'middle', String($event ?? ''))
              "
            />
          </UFormField>
        </div>
      </section>

      <section class="flex flex-col gap-3">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-id-card" class="size-5 text-primary-700" />
          <h3 class="m-0 text-sm font-semibold text-secondary-900">Документ</h3>
        </div>
        <div class="grid gap-3 sm:grid-cols-2 sm:gap-4">
          <UFormField :name="`tourists.${index}.document.type`" label="Тип документа" required>
            <USelect
              :model-value="tourist.document.type"
              :items="documentItems(tourist)"
              value-key="value"
              label-key="title"
              color="neutral"
              variant="outline"
              size="md"
              :ui="controlUi"
              @update:model-value="
                setDocumentType(tourist, $event as AleanTouristDocumentType)
              "
            />
          </UFormField>
          <UFormField
            v-if="tourist.document.type === 'PASSPORT'"
            :name="`tourists.${index}.document.number`"
            label="Серия и номер"
            required
          >
            <UInput
              :model-value="tourist.document.number"
              placeholder="0000 000000"
              class="w-full"
              @update:model-value="setPassportRu(tourist, String($event ?? ''))"
            />
          </UFormField>
          <UFormField
            v-else-if="tourist.document.type === 'BIRTH_CERTIFICATE'"
            :name="`tourists.${index}.document.number`"
            label="Серия и номер свидетельства"
            required
          >
            <UInput
              :model-value="tourist.document.number"
              placeholder="IV-АА123456"
              class="w-full"
              @update:model-value="setBirthCertificate(tourist, String($event ?? ''))"
            />
          </UFormField>
          <UFormField
            v-else
            :name="`tourists.${index}.document.number`"
            label="Номер документа"
            required
          >
            <UInput
              :model-value="tourist.document.number"
              class="w-full"
              @update:model-value="
                orderStore.patchTourist(tourist.touristId, {
                  document: { ...tourist.document, number: String($event ?? '') },
                })
              "
            />
          </UFormField>
          <UFormField :name="`tourists.${index}.document.issuedAt`" label="Дата выдачи" required>
            <UInput
              :model-value="tourist.document.issuedAt"
              type="date"
              class="w-full"
              @update:model-value="
                orderStore.patchTourist(tourist.touristId, {
                  document: { ...tourist.document, issuedAt: String($event ?? '') },
                })
              "
            />
          </UFormField>
          <UFormField :name="`tourists.${index}.document.country`" label="Страна документа" required>
            <UInput
              :model-value="tourist.document.country"
              class="w-full"
              @update:model-value="
                orderStore.patchTourist(tourist.touristId, {
                  document: { ...tourist.document, country: String($event ?? '') },
                })
              "
            />
          </UFormField>
        </div>
      </section>
    </div>

    <section
      v-if="order.package.transfer"
      class="flex flex-col gap-4 sm:rounded-2xl sm:border sm:border-neutral-200 sm:p-5"
    >
      <div class="flex items-center gap-3">
        <UIcon name="i-lucide-car" class="size-6 text-primary-700" />
        <div class="min-w-0">
          <h2 class="m-0 text-lg font-semibold text-secondary-900">Трансфер</h2>
          <p class="mb-0 mt-0.5 text-sm text-secondary-500">
            {{ order.package.transfer.name }} · телефон для встречи, табличка и комментарий
          </p>
        </div>
      </div>
      <div class="grid gap-3 sm:grid-cols-2 sm:gap-4">
        <PhoneInput
          :model-value="order.package.transfer.forConnect"
          name="package.transfer.forConnect"
          label="Телефон для встречи"
          @update:model-value="orderStore.patchTransfer({ forConnect: String($event ?? '') })"
        />
        <UFormField name="package.transfer.nameBoard" label="Табличка" required>
          <UInput
            :model-value="order.package.transfer.nameBoard"
            class="w-full"
            @update:model-value="orderStore.patchTransfer({ nameBoard: String($event ?? '') })"
          />
        </UFormField>
        <UFormField name="package.transfer.wishes" label="Комментарий к трансферу" class="sm:col-span-2">
          <UTextarea
            :model-value="order.package.transfer.wishes ?? ''"
            placeholder="Например: детское кресло"
            :rows="2"
            color="neutral"
            variant="outline"
            :ui="areaUi"
            @update:model-value="orderStore.patchTransfer({ wishes: String($event ?? '') })"
          />
        </UFormField>
      </div>
    </section>

    <UFormField name="personalDataConsent">
      <UCheckbox v-model="personalDataConsent" color="primary">
      <template #label>
        <span class="text-sm text-secondary-500">
          Согласен с
          <NuxtLink to="/obrabotka-personalnyh-dannyh" class="text-primary-700">
            обработкой персональных данных
          </NuxtLink>
        </span>
      </template>
      </UCheckbox>
    </UFormField>

    <UAlert color="error" variant="subtle" v-if="submitError">
      {{ submitError }}
    </UAlert>

    <div class="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
      <UButton variant="outline" color="neutral" :disabled="submitting" @click="emit('back')">
        Назад
      </UButton>
      <UButton color="primary" type="submit" :loading="submitting" class="sm:min-w-52">
        Отправить заявку
      </UButton>
    </div>
  </UForm>
</template>
