<script setup lang="ts">
  import {
    mdiAccountOutline,
    mdiAirplane,
    mdiCalendarMonthOutline,
    mdiClockOutline,
    mdiHomeCityOutline,
    mdiMapMarkerOutline,
  } from '@mdi/js';
  import type { AleanTourBookingAdminListItem } from '#shared/types/response/alean-tour-booking-admin.response';
  import { beautifyDates } from '~/modules/Admin/Booking/utils';

  const { tour } = defineProps<{
    tour: AleanTourBookingAdminListItem;
  }>();

  const priceFormatter = new Intl.NumberFormat('ru-RU');
  const photoFailed = ref(false);

  watch(
    () => tour.photo,
    () => {
      photoFailed.value = false;
    },
  );

  const createdDateFormatter = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });
  const createdDate = computed(() => createdDateFormatter.format(new Date(tour.createdAt)));

  const statusText = computed(() => {
    switch (tour.status) {
      case 'NOT_CONFIRMED':
        return 'Не подтверждено';
      case 'PREPAID':
        return 'Предоплата внесена';
      case 'PAID':
        return 'Полностью оплачено';
      case 'CANCELLED':
        return 'Отменено';
      default:
        return 'Неизвестно';
    }
  });

  const statusColor = computed(() => {
    switch (tour.status) {
      case 'NOT_CONFIRMED':
        return 'orange';
      case 'PREPAID':
        return 'blue';
      case 'PAID':
        return 'green';
      case 'CANCELLED':
        return 'red';
      default:
        return 'grey';
    }
  });

  const statusAccent = computed(
    () =>
      ({
        orange: 'bg-amber-400',
        green: 'bg-emerald-400',
        red: 'bg-rose-400',
        blue: 'bg-sky-400',
        grey: 'bg-slate-300',
      })[statusColor.value],
  );

  const guestsLabel = computed(() => {
    const parts = [`${tour.adults} взр.`];

    if (tour.childrenAges.length) {
      parts.push(`дети ${tour.childrenAges.join(', ')}`);
    }

    return parts.join(' · ');
  });
</script>

<template>
  <NuxtLink
    :to="`/admin/tours/${tour.id}`"
    class="relative flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-solid border-slate-200 bg-white p-4 text-left text-slate-900 no-underline shadow-sm transition-[border-color,box-shadow] hover:border-violet-200 hover:shadow-md sm:p-5"
  >
    <span class="absolute inset-x-0 top-0 h-1" :class="statusAccent" aria-hidden="true" />
    <div class="mb-4 flex w-full flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2 text-xs font-medium">
        <span class="rounded-md bg-slate-100 px-2 py-1 text-slate-600">№{{ tour.id }}</span>
        <span class="text-md3-primary">Тур</span>
      </div>
      <v-chip :color="statusColor" variant="tonal" size="small">
        {{ statusText }}
      </v-chip>
    </div>

    <div class="flex w-full items-start gap-3">
      <img
        v-if="tour.photo && !photoFailed"
        :src="tour.photo"
        alt=""
        width="56"
        height="56"
        loading="lazy"
        class="h-14 w-14 shrink-0 rounded-xl object-cover"
        @error="photoFailed = true"
      />
      <div
        v-else
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400"
        aria-hidden="true"
      >
        <v-icon :icon="mdiHomeCityOutline" size="24" />
      </div>
      <div class="min-w-0">
        <h2 class="m-0 line-clamp-2 text-lg font-semibold leading-6">
          {{ tour.hotelName }}
        </h2>
        <p v-if="tour.roomName" class="mb-0 mt-1 text-sm font-medium leading-5 text-md3-onSurface">
          {{ tour.roomName }}
        </p>
        <p v-if="tour.city" class="mb-0 mt-2 flex items-center gap-1 text-xs text-slate-500">
          <v-icon :icon="mdiMapMarkerOutline" size="15" />
          {{ tour.city }}
        </p>
      </div>
    </div>

    <div
      class="mt-4 flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-slate-50 px-3 py-2.5 text-sm leading-5"
    >
      <v-icon :icon="mdiCalendarMonthOutline" size="18" class="text-md3-primary" />
      <span>{{ beautifyDates(tour.checkIn) }} - {{ beautifyDates(tour.checkOut) }}</span>
      <span class="text-slate-500">· {{ tour.nights }} ночей</span>
    </div>

    <p class="mb-0 mt-3 flex w-full items-center gap-2 text-sm text-slate-600">
      <v-icon :icon="mdiAirplane" size="18" class="shrink-0 text-slate-400" />
      <span class="truncate">Вылет из {{ tour.departCityName }}</span>
    </p>
    <p class="mb-0 mt-2 flex w-full items-center gap-2 text-sm text-slate-600">
      <v-icon :icon="mdiAccountOutline" size="18" class="shrink-0 text-slate-400" />
      <span class="truncate">{{ tour.guestName || 'Гость не указан' }} · {{ guestsLabel }}</span>
    </p>
    <p class="mb-4 mt-2 flex items-center gap-2 text-xs text-slate-500">
      <v-icon :icon="mdiClockOutline" size="16" class="shrink-0 text-slate-400" />
      <span
        >Создано <time :datetime="tour.createdAt">{{ createdDate }}</time></span
      >
    </p>

    <div
      class="mt-auto flex w-full items-end justify-between gap-3 border-0 border-t border-solid border-slate-100 pt-4"
    >
      <div>
        <p class="m-0 text-xl font-semibold tracking-tight">
          {{ priceFormatter.format(tour.totalPrice) }} ₽
        </p>
        <p class="mb-0 mt-1 text-xs text-slate-500">
          Прибыль {{ priceFormatter.format(tour.profit) }} ₽
        </p>
      </div>
      <div class="min-w-0 text-right text-xs text-slate-500">
        <p class="mb-0 truncate">{{ tour.contactPhone }}</p>
        <p class="mb-0 mt-1 truncate">{{ tour.contactEmail }}</p>
      </div>
    </div>
  </NuxtLink>
</template>
