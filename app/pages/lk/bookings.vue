<script setup lang="ts">
  import {
    getStatusColor,
    getStatusIcon,
    getStatusText,
    beautifyDates,
  } from '~/modules/Admin/Booking/utils';
  import { mdiCalendarMonthOutline, mdiMapMarker, mdiPencil, mdiWhatsapp } from '@mdi/js';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import { parsePhoneNumber } from 'libphonenumber-js';

  definePageMeta({
    layout: 'lk',
    middleware: ['auth-user-only'],
  });

  const authUser = useAuthUser();

  const { data: user, refresh } = await useAsyncData('user-full-info', () =>
    $fetch(`/api/users/${authUser.value?.id}/main-info`),
  );
  const deleteConfirmSnackBar = ref(false);

  const deleteBooking = async (bookingId: number) => {
    deleteConfirmSnackBar.value = false;
    await $fetch(`/api/bookings/${bookingId}`, {
      method: 'DELETE',
    });
  };

  const whatsLink = (booking) =>
    `whatsapp://send?phone=${booking.managedBy.phone}&text=Здравствуйте! Расскажите подробнее про: ${booking.listing.title}. https://aura-tour-abkhazia.ru/listing/${booking.listing.id}`;
</script>

<template>
  <h2 class="title">Мои бронирования</h2>
  <div
    v-for="booking in user.userBookings"
    :key="booking.id"
    class="w-full bg-md3-surface rounded-2xl mb-4 shadow-md overflow-hidden p-4 md:flex md:justify-between md:items-start gap-6 border border-md3-outline"
  >
    <!-- Левая колонка: фото и инфа -->
    <div class="md:flex md:gap-4 md:w-2/3">
      <img
        :src="booking.listing.photo"
        alt="Фото объекта"
        class="w-full md:w-48 h-32 md:h-32 object-cover rounded-lg"
      />

      <div class="mt-4 md:mt-0">
        <h2 class="text-xl font-semibold text-md3-onSurface">{{ booking.listing.title }}</h2>
        <div v-if="booking.roomId" class="flex items-center text-md3-onSurface mt-2">
          Номер: {{ booking.room.name }}
        </div>
        <div class="flex items-center text-sm text-md3-onSurfaceVariant mt-2">
          <v-icon small class="mr-1" color="primary" :icon="mdiCalendarMonthOutline" />
          {{ beautifyDates(booking.checkIn) }} – {{ beautifyDates(booking.checkOut) }}
        </div>

        <p class="text-sm text-md3-onSurfaceVariant mt-1">
          Создано: {{ beautifyDates(booking.createdAt) }}
        </p>

        <div class="mt-3">
          <v-chip
            :prepend-icon="getStatusIcon(booking.status)"
            :color="getStatusColor(booking.status)"
          >
            {{ getStatusText(booking.status) }}
          </v-chip>
        </div>
      </div>
    </div>

    <!-- Правая колонка: контакты -->
    <div class="mt-6 md:mt-0 md:w-1/3 flex gap-4 items-start">
      <div>
        <v-avatar v-if="booking.managedBy.avatar">
          <v-img :src="booking.managedBy.avatar" />
        </v-avatar>
        <v-avatar v-else color="primary" size="50">
          {{ booking.managedBy.name[0] }}
        </v-avatar>
      </div>

      <div>
        <div class="font-medium text-md3-onSurface">{{ booking.managedBy.name }}</div>
        <div class="text-sm text-md3-onSurfaceVariant">
          {{ parsePhoneNumber(booking.managedBy.phone).formatNational() }}
        </div>

        <v-chip
          class="mt-3"
          variant="flat"
          :href="whatsLink(booking)"
          :prepend-icon="mdiWhatsapp"
          color="success"
        >
          Написать в WhatsApp
        </v-chip>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .title {
    color: rgb(var(--md3-onSurface));
    font-size: 1.5rem;
    font-weight: 600;
    margin-bottom: 1.5rem;
  }

  .contacts {
    display: flex;
    gap: 16px;
    margin-left: 24px;
    margin-top: 8px;

    .name {
      font-size: 18px;
      font-weight: bold;
      margin-bottom: 4px;
      color: rgb(var(--md3-onSurface));
    }
  }

  .header {
    flex-wrap: wrap;
    display: flex;
    margin-top: 24px;
    gap: 8px;
  }

  .header__title {
    font-weight: bold;
    font-size: 24px;
    margin-bottom: 4px;
    color: rgb(var(--md3-onSurface));
  }

  .header__img {
    width: 200px;
    height: 150px;
    object-fit: cover;
    border-radius: 8px;
  }

  .header__info {
    margin-left: 16px;
  }

  .header__name {
    font-weight: bold;
    font-size: 18px;
    color: rgb(var(--md3-onSurface));
  }

  .header__dates,
  .header__status {
    font-size: 16px;
    color: rgb(var(--md3-onSurfaceVariant));
    display: flex;
    align-items: center;
    margin-top: 8px;
  }

  // Стили для карточек бронирований
  .booking-card {
    background: rgb(var(--md3-surface));
    border: 1px solid rgb(var(--md3-outline));
    transition: all 0.3s ease;

    &:hover {
      border-color: rgb(var(--md3-primary));
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
    }
  }

  // Стили для аватаров
  .v-avatar {
    border: 2px solid rgb(var(--md3-outline));
  }

  // Стили для чипов
  .v-chip {
    border-radius: 16px;

    &.v-chip--variant-flat {
      background: rgb(var(--md3-primaryContainer));
      color: rgb(var(--md3-onPrimaryContainer));
    }
  }

  // Стили для изображений
  img {
    border: 1px solid rgb(var(--md3-outlineVariant));
  }

  // Общие стили для текста
  h1,
  h2,
  h3,
  h4,
  h5,
  h6 {
    color: rgb(var(--md3-onSurface));
  }

  .text-gray-900 {
    color: rgb(var(--md3-onSurface)) !important;
  }

  .text-gray-800 {
    color: rgb(var(--md3-onSurface)) !important;
  }

  .text-gray-600 {
    color: rgb(var(--md3-onSurfaceVariant)) !important;
  }

  .text-gray-500 {
    color: rgb(var(--md3-onSurfaceVariant)) !important;
  }

  // Стили для иконок
  .v-icon {
    color: rgb(var(--md3-onSurfaceVariant));
  }

  // Адаптивные стили
  @media screen and (max-width: 450px) {
    .header__img {
      width: 120px;
      height: 100px;
      object-fit: cover;
      border-radius: 8px;
    }

    .booking-card {
      padding: 1rem;
    }
  }

  // Стили для состояний hover
  .booking-card:hover {
    .v-icon {
      color: rgb(var(--md3-primary));
    }
  }

  // Стили для фокуса
  .v-chip:focus {
    outline: 2px solid rgb(var(--md3-primary));
    outline-offset: 2px;
  }
</style>
