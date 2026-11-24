<script setup lang="ts">
  import { mdiAccountSearchOutline, mdiCarOutline } from '@mdi/js';
  import { ADMIN_BOOKING_STATUS_OPTIONS } from '~/modules/Admin/Booking/model/adminBookingEditModal';
  import type { BookingGuestFormState } from '~/modules/Admin/BookingCRUD/composables/useBookingCrud';

  defineProps<{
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

  const rules = {
    name: (value: string) => (Boolean(value) && value.trim().length >= 2) || 'Введите имя',
    surname: (value: string) => (Boolean(value) && value.trim().length >= 2) || 'Введите фамилию',
    phone: (value: string) => value.replace(/\D/g, '').length >= 10 || 'Введите телефон',
  };
</script>

<template>
  <v-form class="space-y-3" @submit.prevent="emit('submit')">
    <div class="flex items-center justify-between gap-2">
      <div class="text-base font-semibold text-slate-900">Гость</div>
      <v-btn
        size="small"
        variant="tonal"
        color="primary"
        :prepend-icon="mdiAccountSearchOutline"
        @click="emit('findUser')"
      >
        {{ chosenUserLabel ? 'Сменить' : 'Найти' }}
      </v-btn>
    </div>
    <p v-if="chosenUserLabel" class="!mt-1 text-sm text-slate-600">
      Привязан: {{ chosenUserLabel }}
    </p>

    <div class="grid grid-cols-2 gap-2">
      <v-text-field
        v-model="form.userName"
        variant="outlined"
        density="compact"
        label="Имя"
        hide-details="auto"
        :rules="[rules.name]"
      />
      <v-text-field
        v-model="form.userSurname"
        variant="outlined"
        density="compact"
        label="Фамилия"
        hide-details="auto"
        :rules="[rules.surname]"
      />
      <v-text-field
        v-model="form.userPatronymic"
        variant="outlined"
        density="compact"
        label="Отчество"
        hide-details="auto"
      />
      <v-text-field
        v-model="form.userPhone"
        variant="outlined"
        density="compact"
        label="Телефон"
        hide-details="auto"
        :rules="[rules.phone]"
      />
      <v-text-field
        v-model="form.userEmail"
        variant="outlined"
        density="compact"
        label="Email"
        hide-details="auto"
      />
    </div>
    <v-select
      v-model="form.status"
      label="Статус"
      :items="ADMIN_BOOKING_STATUS_OPTIONS"
      item-title="text"
      item-value="value"
      variant="outlined"
      density="compact"
      hide-details
    />

    <div v-if="isAlean && form.guests.length">
      <div class="mb-2 text-sm font-semibold text-slate-900">Остальные гости</div>
      <div v-for="(guest, index) in form.guests" :key="index" class="mb-2 grid grid-cols-3 gap-2">
        <v-text-field
          v-model="guest.name"
          variant="outlined"
          density="compact"
          :label="`Имя, гость ${index + 2}`"
          hide-details="auto"
          :rules="[rules.name]"
        />
        <v-text-field
          v-model="guest.surname"
          variant="outlined"
          density="compact"
          label="Фамилия"
          hide-details="auto"
          :rules="[rules.surname]"
        />
        <v-text-field
          v-model="guest.patronymic"
          variant="outlined"
          density="compact"
          label="Отчество"
          hide-details="auto"
        />
      </div>
    </div>

    <v-textarea
      v-model="form.comment"
      variant="outlined"
      density="compact"
      rows="2"
      auto-grow
      hide-details
      label="Комментарий"
    />

    <div class="flex items-center justify-between gap-3">
      <div class="inline-flex items-center gap-2 text-sm text-slate-900">
        <v-icon :icon="mdiCarOutline" size="18" />
        <span>Трансфер</span>
      </div>
      <v-switch v-model="form.transfer" hide-details color="primary" density="compact" inset />
    </div>
    <v-textarea
      v-if="form.transfer"
      v-model="form.transferComment"
      variant="outlined"
      density="compact"
      rows="2"
      auto-grow
      hide-details
      label="Детали трансфера"
    />

    <v-btn block rounded="lg" color="primary" type="submit" :loading="pending">
      {{ isEdit ? 'Сохранить' : 'Создать бронь' }}
    </v-btn>
  </v-form>
</template>
