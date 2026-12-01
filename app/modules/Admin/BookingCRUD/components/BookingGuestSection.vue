<script setup lang="ts">
    import type { BookingGuestFormState } from '~/modules/Admin/BookingCRUD/composables/useBookingCrud';
  
  const props = defineProps<{
    isAlean: boolean;
    pending: boolean;
    chosenUserLabel: string;
    isEdit: boolean;
  }>();

  const form = defineModel<BookingGuestFormState>('form', { required: true });

  const emit = defineEmits<{
    submit: [];
    findUser: [];
  }>();

  function validate(form: BookingGuestFormState) {
    const errors: { name: string; message: string }[] = [];
    if (form.userName.trim().length < 2) errors.push({ name: 'userName', message: 'Введите имя гостя.' });
    if (form.userSurname.trim().length < 2) {
      errors.push({ name: 'userSurname', message: 'Введите фамилию гостя.' });
    }
    if (form.userPhone.replace(/\D/g, '').length < 10) {
      errors.push({ name: 'userPhone', message: 'Введите телефон гостя.' });
    }
    if (props.isAlean) {
      form.guests.forEach((guest, index) => {
        if (!guest.name.trim()) {
          errors.push({ name: `guests.${index}.name`, message: 'Заполните данные дополнительных гостей.' });
        }
        if (!guest.surname.trim()) {
          errors.push({
            name: `guests.${index}.surname`,
            message: 'Заполните данные дополнительных гостей.',
          });
        }
      });
    }
    return errors;
  }
</script>

<template>
  <UForm :validate="validate" :state="form" class="space-y-3" @submit="emit('submit')">
    <div class="flex items-center justify-between gap-2">
      <div class="text-base font-semibold text-slate-900">Гость</div>
      <UButton
        type="button"
        size="sm"
        variant="soft"
        color="primary"
        @click="emit('findUser')"
      >
        <template #leading>
          <UIcon name="i-lucide-user-search" class="size-[18px]" />
        </template>
        {{ chosenUserLabel ? 'Сменить' : 'Найти' }}
      </UButton>
    </div>
    <p v-if="chosenUserLabel" class="!mt-1 text-sm text-slate-600">
      Привязан: {{ chosenUserLabel }}
    </p>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-2">
      <UFormField name="userName" label="Имя" class="w-full" required>
        <UInput v-model="form.userName" class="w-full" />
      </UFormField>
      <UFormField name="userSurname" label="Фамилия" class="w-full" required>
        <UInput v-model="form.userSurname" class="w-full" />
      </UFormField>
      <UFormField name="userPatronymic" label="Отчество" class="w-full">
        <UInput v-model="form.userPatronymic" class="w-full" />
      </UFormField>
      <UFormField name="userPhone" label="Телефон" class="w-full" required>
        <UInput v-model="form.userPhone" class="w-full" />
      </UFormField>
      <UFormField name="userEmail" label="Email" class="w-full">
        <UInput v-model="form.userEmail" class="w-full" />
      </UFormField>
    </div>

    <div v-if="isAlean && form.guests.length">
      <div class="mb-2 text-sm font-semibold text-slate-900">Остальные гости</div>
      <div
        v-for="(guest, index) in form.guests"
        :key="index"
        class="mb-2 grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-2 xl:grid-cols-3"
      >
        <UFormField :name="`guests.${index}.name`" :label="`Имя, гость ${index + 2}`" class="w-full" required>
          <UInput v-model="guest.name" class="w-full" />
        </UFormField>
        <UFormField :name="`guests.${index}.surname`" label="Фамилия" class="w-full" required>
          <UInput v-model="guest.surname" class="w-full" />
        </UFormField>
        <UFormField :name="`guests.${index}.patronymic`" label="Отчество" class="w-full">
          <UInput
            :model-value="guest.patronymic ?? undefined"
            class="w-full"
            @update:model-value="guest.patronymic = $event == null ? null : String($event)"
          />
        </UFormField>
      </div>
    </div>

    <UFormField name="comment" label="Комментарий" class="w-full">
      <UTextarea v-model="form.comment" :rows="2" autoresize class="w-full" />
    </UFormField>

    <div class="flex items-center justify-between gap-3">
      <div class="inline-flex items-center gap-2 text-sm text-slate-900">
        <UIcon name="i-lucide-car" class="size-[18px]" />
        <span>Трансфер</span>
      </div>
      <USwitch v-model="form.transfer" color="primary" />
    </div>
    <UFormField v-if="form.transfer" name="transferComment" label="Детали трансфера" class="w-full">
      <UTextarea v-model="form.transferComment" :rows="2" autoresize class="w-full" />
    </UFormField>

    <UButton class="w-full rounded-lg" color="primary" variant="solid" type="submit" :loading="pending">
      {{ isEdit ? 'Сохранить' : 'Создать бронь' }}
    </UButton>
  </UForm>
</template>
