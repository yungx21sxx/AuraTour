<script setup lang="ts">
  import { SCOPES } from '#shared/auth/scopes';
  import {
    mdiAccountGroupOutline,
    mdiCalendarMonthOutline,
    mdiCash,
    mdiCashLock,
    mdiChevronRight,
    mdiMapMarker,
    mdiMessageTextOutline,
    mdiPhoneOutline,
    mdiWeatherNight,
    mdiWhatsapp,
  } from '@mdi/js';
  import { parsePhoneNumberFromString } from 'libphonenumber-js';
  import { apiFetch } from '~/common/api/client';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import {
    beautifyDates,
    getStatusColor,
    getStatusIcon,
    getStatusText,
  } from '~/modules/Admin/Booking/utils';

  definePageMeta({
    layout: 'lk',
    requiredScopes: [SCOPES.AUTH],
  });

  const authUser = useAuthUser();

  const { data: user } = await useAsyncData('user-full-info', () =>
    apiFetch(`/api/users/${authUser.value?.id}/main-info`),
  );

  if (!user.value) {
    throw createError({
      statusCode: 404,
      statusMessage: 'Пользователь не найден',
    });
  }
  const currencyFormatter = new Intl.NumberFormat('ru-RU');

  function formatPrice(value?: number | null) {
    return `${currencyFormatter.format(value || 0)} руб.`;
  }

  function formatManagerPhone(phone?: string | null) {
    if (!phone) {
      return 'Телефон не указан';
    }

    try {
      return parsePhoneNumberFromString(phone)?.formatNational() || phone;
    } catch {
      return phone;
    }
  }

  const whatsLink = (booking: any) => {
    const managerPhone = booking.managedBy?.phone;

    if (!managerPhone) {
      return undefined;
    }

    return `https://wa.me/${managerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(
      `Здравствуйте! Расскажите подробнее про: ${booking.listing.title}. https://aura-tour-abkhazia.ru/listing/${booking.listing.id}`,
    )}`;
  };

  const telegramLink = (booking: any) =>
    booking.managedBy?.telegram
      ? `https://t.me/${String(booking.managedBy.telegram).replace(/^@/, '')}`
      : null;

  const totalGuests = (booking: any) => booking.adults + booking.childrens;
</script>

<template>
  <section class="space-y-6">
    <div>
      <h2 class="text-2xl font-bold text-slate-900">Мои бронирования</h2>
      <p class="mt-1 text-sm text-slate-500">
        Актуальные статусы, детали поездки и быстрые контакты с менеджером
      </p>
    </div>

    <v-empty-state
      v-if="user?.userBookings?.length === 0"
      title="Бронирований пока нет"
      text="Когда вы отправите заявку или оформите бронирование, оно появится здесь."
    ></v-empty-state>

    <v-card
      v-for="booking in user?.userBookings"
      :key="booking.id"
      class="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm"
      elevation="0"
    >
      <div class="grid grid-cols-1 gap-6 p-5 lg:grid-cols-[220px_minmax(0,1fr)_320px]">
        <div>
          <img
            :src="booking.listing.photo"
            alt="Фото объекта"
            class="h-44 w-full rounded-3xl border border-slate-200 object-cover"
          />
        </div>

        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <h3 class="truncate text-xl font-semibold text-slate-900">
              {{ booking.listing.title }}
            </h3>
            <v-chip
              size="small"
              :prepend-icon="getStatusIcon(booking.status)"
              :color="getStatusColor(booking.status)"
              rounded="lg"
            >
              {{ getStatusText(booking.status) }}
            </v-chip>
            <v-chip
              v-if="booking.roomId && booking.room"
              size="small"
              variant="tonal"
              color="primary"
              rounded="lg"
            >
              Номер: {{ booking.room.name }}
            </v-chip>
          </div>

          <div class="mt-3 flex flex-wrap gap-2">
            <v-chip size="small" variant="outlined" rounded="lg">
              <template #prepend>
                <v-icon :icon="mdiMapMarker" size="16" />
              </template>
              {{ booking.listing.city }}, {{ booking.listing.address }}
            </v-chip>

            <v-chip size="small" variant="outlined" rounded="lg">
              <template #prepend>
                <v-icon :icon="mdiCalendarMonthOutline" size="16" />
              </template>
              {{ beautifyDates(new Date(booking.checkIn)) }} -
              {{ beautifyDates(new Date(booking.checkOut)) }}
            </v-chip>

            <v-chip size="small" variant="outlined" rounded="lg">
              <template #prepend>
                <v-icon :icon="mdiWeatherNight" size="16" />
              </template>
              {{ booking.nightsCount }} ночей
            </v-chip>
          </div>

          <div class="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div class="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Гости
              </div>
              <div class="mt-2 flex items-center gap-2 text-base font-semibold text-slate-900">
                <v-icon :icon="mdiAccountGroupOutline" size="18" class="text-slate-400" />
                {{ totalGuests(booking) }}
              </div>
              <div class="mt-1 text-sm text-slate-500">
                {{ booking.adults }} взрослых<span v-if="booking.childrens > 0"
                  >, {{ booking.childrens }} детей</span
                >
              </div>
            </div>

            <div class="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4">
              <div class="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-700">
                Общая цена
              </div>
              <div class="mt-2 flex items-center gap-2 text-base font-semibold text-slate-900">
                <v-icon :icon="mdiCash" size="18" class="text-emerald-600" />
                {{
                  booking.bonusApplied
                    ? formatPrice(booking.totalPriceWithBonus)
                    : formatPrice(booking.totalPrice)
                }}
              </div>
              <div v-if="booking.bonusApplied" class="mt-1 text-sm text-slate-500">
                Без бонусов: {{ formatPrice(booking.totalPrice) }}
              </div>
            </div>

            <div class="rounded-2xl border border-violet-200 bg-violet-50/80 p-4">
              <div class="text-xs font-semibold uppercase tracking-[0.18em] text-violet-700">
                Предоплата
              </div>
              <div class="mt-2 flex items-center gap-2 text-base font-semibold text-slate-900">
                <v-icon :icon="mdiCashLock" size="18" class="text-violet-600" />
                {{
                  booking.bonusApplied
                    ? formatPrice(booking.prepayWithBonus)
                    : formatPrice(booking.prepay)
                }}
              </div>
              <div v-if="booking.bonusApplied" class="mt-1 text-sm text-slate-500">
                Списано бонусов: {{ booking.bonusAppliedCount }}
              </div>
            </div>

            <div class="rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              <div class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Создано
              </div>
              <div class="mt-2 text-base font-semibold text-slate-900">
                {{ beautifyDates(new Date(booking.createdAt)) }}
              </div>
              <div class="mt-1 text-sm text-slate-500">ID брони: {{ booking.id }}</div>
            </div>
          </div>
        </div>

        <div class="rounded-3xl border border-slate-200 bg-slate-50/80 p-5">
          <div class="flex items-start gap-4">
            <v-avatar v-if="booking.managedBy?.avatar" size="56">
              <v-img :src="booking.managedBy.avatar" />
            </v-avatar>
            <v-avatar v-else-if="booking.managedBy" color="primary" size="56">
              {{ booking.managedBy.name[0] }}
            </v-avatar>

            <div class="min-w-0">
              <div class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
                Ваш менеджер
              </div>
              <div class="mt-1 text-lg font-semibold text-slate-900">
                {{ booking.managedBy?.name }} {{ booking.managedBy?.surname || '' }}
              </div>
              <div class="mt-2 flex items-center gap-2 text-sm text-slate-500">
                <v-icon :icon="mdiPhoneOutline" size="16" class="text-slate-400" />
                {{ formatManagerPhone(booking.managedBy?.phone) }}
              </div>
            </div>
          </div>

          <div class="mt-4 flex flex-col gap-2">
            <v-btn
              variant="flat"
              color="success"
              rounded="xl"
              :href="whatsLink(booking)"
              :disabled="!whatsLink(booking)"
              :prepend-icon="mdiWhatsapp"
            >
              Написать в WhatsApp
            </v-btn>

            <v-btn
              v-if="telegramLink(booking)"
              color="info"
              rounded="xl"
              :href="telegramLink(booking) || undefined"
              :prepend-icon="mdiMessageTextOutline"
            >
              Написать в Telegram
            </v-btn>

            <v-btn
              variant="text"
              color="primary"
              rounded="xl"
              :href="
                booking.listing.CID
                  ? `/hotel/${booking.listing.CID}`
                  : `/listing/${booking.listing.id}`
              "
              :append-icon="mdiChevronRight"
            >
              Открыть объект
            </v-btn>
          </div>
        </div>
      </div>
    </v-card>
  </section>
</template>
