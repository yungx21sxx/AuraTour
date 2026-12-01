<script setup lang="ts">
    import type { PropType } from 'vue';
    import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import type {
    BookingFormData,
    BookingGuest,
    BookingPeopleCount,
  } from '~/modules/Listing/entities/booking/model/checkout.types';

  const props = defineProps({
    submitButtonText: {
      type: String,
      default: 'Отправить заявку',
    },
    pending: {
      type: Boolean,
      default: false,
    },
    submitError: {
      type: Boolean,
      default: false,
    },
    initialData: {
      type: Object as PropType<Partial<BookingFormData>>,
      default: () => ({}),
    },
    isAlean: {
      type: Boolean,
      default: false,
    },
    peopleCount: {
      type: Object as PropType<BookingPeopleCount>,
      default: () => ({
        adults: 1,
        children: 0,
        childrenAges: [],
      }),
    },
  });

  const emit = defineEmits<{
    (event: 'submit', value: BookingFormData): void;
  }>();

  const authUser = useAuthUser();
  const additionalGuestsCount = ref(0);
  const fieldUi = {
    root: 'w-full',
    base: 'h-11 w-full rounded-xl! bg-white px-3.5 text-sm text-secondary-900 shadow-none ring-1! ring-neutral-300! outline-none! placeholder:text-secondary-400 focus-visible:ring-2! focus-visible:ring-primary-700! focus-visible:outline-none!',
  };
  const areaUi = {
    root: 'w-full',
    base: 'min-h-28 w-full rounded-xl! bg-white px-3.5 py-3 text-sm text-secondary-900 shadow-none ring-1! ring-neutral-300! outline-none! placeholder:text-secondary-400 focus-visible:ring-2! focus-visible:ring-primary-700! focus-visible:outline-none!',
  };

  function validate(form: BookingFormData & { consent: boolean }) {
    const errors: { name: string; message: string }[] = [];
    if (!form.userName.trim()) errors.push({ name: 'userName', message: 'Введите имя' });
    if (!form.userSurname.trim()) errors.push({ name: 'userSurname', message: 'Введите фамилию' });
    if (!/^\+?\d{10,15}$/.test(form.userPhone)) {
      errors.push({ name: 'userPhone', message: 'Введите номер телефона' });
    }
    if (!form.userEmail.trim()) errors.push({ name: 'userEmail', message: 'Введите email' });
    if (!form.consent) {
      errors.push({ name: 'consent', message: 'Необходимо согласие на обработку данных' });
    }
    if (props.isAlean) {
      form.guests.forEach((guest, index) => {
        if (!guest.name.trim()) errors.push({ name: `guests.${index}.name`, message: 'Введите имя' });
        if (!guest.surname.trim()) {
          errors.push({ name: `guests.${index}.surname`, message: 'Введите фамилию' });
        }
      });
    }
    return errors;
  }

  const formData = reactive<BookingFormData & { consent: boolean }>({
    userName: props.initialData.userName || authUser.value?.name || '',
    userSurname: props.initialData.userSurname || authUser.value?.surname || '',
    userPatronymic: props.initialData.userPatronymic || authUser.value?.patronymic || '',
    userPhone: props.initialData.userPhone || authUser.value?.phone || '',
    userEmail: props.initialData.userEmail || authUser.value?.email || '',
    comment: props.initialData.comment || '',
    transfer: props.initialData.transfer || false,
    transferComment: props.initialData.transferComment || '',
    guests: props.initialData.guests || [],
    consent: false,
  });

  function syncGuests() {
    const guests: BookingGuest[] = [...formData.guests];

    while (guests.length < additionalGuestsCount.value) {
      guests.push({
        name: '',
        surname: '',
        patronymic: '',
      });
    }

    formData.guests = guests.slice(0, additionalGuestsCount.value);
  }

  watch(
    () => props.peopleCount,
    (value) => {
      if (!props.isAlean) {
        return;
      }

      additionalGuestsCount.value = value.adults + value.childrenAges.length - 1;
      syncGuests();
    },
    {
      immediate: true,
      deep: true,
    },
  );

  function submitForm() {
    emit('submit', {
      userName: formData.userName,
      userSurname: formData.userSurname,
      userPatronymic: formData.userPatronymic,
      userPhone: formData.userPhone,
      userEmail: formData.userEmail,
      comment: formData.comment,
      transfer: formData.transfer,
      transferComment: formData.transferComment,
      guests: formData.guests,
    });
  }
</script>

<template>
  <UForm
    :validate="validate"
    :state="formData"
    class="flex flex-col gap-8 [&_label]:text-sm [&_label]:font-medium [&_label]:text-secondary-800"
    @submit="submitForm"
  >
    <div>
      <h2 class="m-0 text-lg font-semibold tracking-tight text-secondary-900">Данные гостя</h2>
      <p class="mt-1 mb-4 text-sm leading-6 text-secondary-500">На этого человека оформим заявку.</p>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
        <UFormField name="userName" label="Имя" required>
          <UInput v-model="formData.userName" color="neutral" variant="outline" size="md" :ui="fieldUi" />
        </UFormField>
        <UFormField name="userSurname" label="Фамилия" required>
          <UInput v-model="formData.userSurname" color="neutral" variant="outline" size="md" :ui="fieldUi" />
        </UFormField>
        <UFormField name="userPatronymic" label="Отчество">
          <UInput
            :model-value="formData.userPatronymic ?? undefined"
            color="neutral"
            variant="outline"
            size="md"
            :ui="fieldUi"
            @update:model-value="formData.userPatronymic = $event == null ? null : String($event)"
          />
        </UFormField>
      </div>

      <div class="mt-4 flex flex-col gap-4">
        <PhoneInput v-model="formData.userPhone" name="userPhone" :ui="fieldUi" />
        <UFormField name="userEmail" label="Email" required>
          <UInput v-model="formData.userEmail" color="neutral" variant="outline" size="md" :ui="fieldUi" placeholder="example@example.com">
          </UInput>
        </UFormField>
      </div>

      <p class="mt-2 text-sm leading-6 text-secondary-500">
        После подтверждения ваучер придёт на эту почту.
      </p>
    </div>

    <div v-if="isAlean && additionalGuestsCount > 0">
      <h3 class="m-0 text-lg font-semibold tracking-tight text-secondary-900">Остальные гости</h3>
      <p class="mt-1 mb-4 text-sm leading-6 text-secondary-500">
        Имя и фамилия каждого, кто едет вместе с вами.
      </p>

      <div class="space-y-4">
        <div v-for="(guest, index) in formData.guests" :key="index">
          <div class="mb-3 text-sm font-semibold text-secondary-900">Гость {{ index + 2 }}</div>

          <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
            <UFormField :name="`guests.${index}.name`" label="Имя" required>
              <UInput v-model="guest.name" color="neutral" variant="outline" size="md" :ui="fieldUi" />
            </UFormField>
            <UFormField :name="`guests.${index}.surname`" label="Фамилия" required>
              <UInput v-model="guest.surname" color="neutral" variant="outline" size="md" :ui="fieldUi" />
            </UFormField>
            <UFormField :name="`guests.${index}.patronymic`" label="Отчество">
              <UInput
                :model-value="guest.patronymic ?? undefined"
                color="neutral"
                variant="outline"
                size="md"
                :ui="fieldUi"
                @update:model-value="guest.patronymic = $event == null ? null : String($event)"
              />
            </UFormField>
          </div>
        </div>
      </div>
    </div>

    <div>
      <h3 class="m-0 mb-4 text-lg font-semibold tracking-tight text-secondary-900">Пожелания</h3>

      <UFormField name="comment" label="Комментарий">
        <UTextarea
          v-model="formData.comment"
          color="neutral"
          variant="outline"
          :rows="5"
          :ui="areaUi"
          autoresize
          placeholder="Дополнительная информация и ваши пожелания"
        />
      </UFormField>

      <div>
        <div class="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-neutral-100 px-4 py-3">
          <div class="inline-flex items-center gap-3 text-sm font-medium text-secondary-900">
            <UIcon name="i-lucide-car" class="size-5 text-primary-700" />
            <span>Нужен ли вам трансфер?</span>
          </div>
          <USwitch v-model="formData.transfer" color="primary" />
        </div>

        <div v-if="formData.transfer" class="mt-4">
          <UFormField name="transferComment" label="Детали трансфера">
            <UTextarea
              v-model="formData.transferComment"
              color="neutral"
              variant="outline"
              :rows="3"
              :ui="areaUi"
              autoresize
              placeholder="Напишите, откуда вас встретить, время прибытия и другие детали"
            />
          </UFormField>
        </div>
      </div>
    </div>

    <div>
      <UFormField name="consent">
        <UCheckbox v-model="formData.consent" color="primary">
          <template #label>
            <span class="text-sm leading-6 text-secondary-500">
              Я соглашаюсь с
              <NuxtLink to="/obrabotka-personalnyh-dannyh" class="text-primary-700">
                обработкой персональных данных
              </NuxtLink>
            </span>
          </template>
        </UCheckbox>
      </UFormField>

      <div class="mt-4">
        <UButton
          class="w-full justify-center"
          size="lg"
          color="primary"
          type="submit"
          :loading="pending"
        >
          {{ submitButtonText }}
        </UButton>
      </div>

      <UAlert
        v-if="submitError"
        class="mt-4 rounded-xl"
        color="error"
        variant="subtle"
        description="Заявка не отправлена, возникла ошибка"
      />
    </div>

    <p class="m-0 text-sm leading-6 text-secondary-500">
      Отправляя заявку на бронирование, вы соглашаетесь с
      <NuxtLink to="/obrabotka-personalnyh-dannyh" class="text-primary-700">
        обработкой персональных данных
      </NuxtLink>
      и
      <NuxtLink to="/polzovatelskoe-soglashenie" class="text-primary-700">
        условиями пользовательских соглашений
      </NuxtLink>
    </p>
  </UForm>
</template>
