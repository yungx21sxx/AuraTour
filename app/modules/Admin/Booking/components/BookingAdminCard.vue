<script setup lang="ts">
    import type { BookingItemWithListingAdminResponse } from '~/modules/Admin/Booking/types/response.types';
    import {
    beautifyDates,
    getAleanPaymentStatusText,
    getStatusColor,
    getStatusText,
  } from '~/modules/Admin/Booking/utils';

  const { booking } = defineProps<{
    booking: BookingItemWithListingAdminResponse;
  }>();

  defineEmits<{
    open: [];
  }>();

  const priceFormatter = new Intl.NumberFormat('ru-RU');
  const photoFailed = ref(false);
  watch(
    () => booking.listing.photo,
    () => {
      photoFailed.value = false;
    },
  );
  const createdDateFormatter = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });
  const createdDate = computed(() => createdDateFormatter.format(new Date(booking.createdAt)));
  const guestName = computed(() =>
    booking.user
      ? [booking.user.name, booking.user.surname, booking.user.patronymic].filter(Boolean).join(' ')
      : [booking.userName, booking.userSurname, booking.userPatronymic].filter(Boolean).join(' '),
  );
  const statusText = computed(() => {
    if (booking.isLandlordCreated) return 'Закрыто владельцем';
    if (booking.aleanPaymentInfo) {
      return getAleanPaymentStatusText(booking.aleanPaymentInfo.paymentStatus);
    }
    return getStatusText(booking.status);
  });
  type StatusUiColor =
    | 'primary'
    | 'secondary'
    | 'tertiary'
    | 'neutral'
    | 'error'
    | 'success'
    | 'warning'
    | 'info';

  function uiStatusColor(color: string): StatusUiColor {
    if (color === 'green') return 'success';
    if (color === 'red') return 'error';
    if (color === 'blue') return 'info';
    if (color === 'orange' || color === 'amber') return 'warning';
    if (color === 'grey' || color === 'gray') return 'neutral';
    if (
      color === 'primary' ||
      color === 'secondary' ||
      color === 'tertiary' ||
      color === 'neutral' ||
      color === 'error' ||
      color === 'success' ||
      color === 'warning' ||
      color === 'info'
    ) {
      return color;
    }
    return 'neutral';
  }

  const rawStatusColor = computed(() => {
    if (booking.isLandlordCreated) return 'green';
    if (booking.aleanPaymentInfo) return 'secondary';
    return getStatusColor(booking.status);
  });
  const statusColor = computed(() => uiStatusColor(rawStatusColor.value));
  const statusAccent = computed(
    () =>
      ({
        orange: 'bg-amber-400',
        amber: 'bg-amber-400',
        green: 'bg-emerald-400',
        red: 'bg-rose-400',
        blue: 'bg-sky-400',
        secondary: 'bg-violet-400',
        grey: 'bg-slate-300',
        gray: 'bg-slate-300',
      })[rawStatusColor.value],
  );
</script>

<template>
  <button
    type="button"
    class="group relative flex h-full w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border border-solid border-slate-200 bg-white p-4 text-left text-slate-900 shadow-sm transition-[border-color,box-shadow] hover:border-violet-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 sm:p-5"
    :aria-label="`Открыть бронирование №${booking.id}: ${booking.listing.title}`"
    aria-haspopup="dialog"
    @click="$emit('open')"
  >
    <span class="absolute inset-x-0 top-0 h-1" :class="statusAccent" aria-hidden="true" />
    <span class="mb-4 flex w-full flex-wrap items-center justify-between gap-2">
      <span class="flex items-center gap-2 text-xs font-medium">
        <span class="rounded-md bg-slate-100 px-2 py-1 text-slate-600">№{{ booking.id }}</span>
        <span class="text-primary-700">{{
          booking.sourceType === 'ALEAN' ? 'Алеан' : 'Наш объект'
        }}</span>
      </span>
      <UBadge :color="statusColor" variant="soft" size="sm">
        {{ statusText }}
      </UBadge>
    </span>

    <span class="flex w-full items-start gap-3">
      <img
        v-if="booking.listing.photo && !photoFailed"
        :src="booking.listing.photo"
        alt=""
        width="56"
        height="56"
        loading="lazy"
        class="h-14 w-14 shrink-0 rounded-xl object-cover"
        @error="photoFailed = true"
      />
      <span
        v-else
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400"
        aria-hidden="true"
      >
        <UIcon name="i-lucide-building" class="size-6" />
      </span>
      <span class="min-w-0">
        <span class="line-clamp-2 text-lg font-semibold leading-6">
          {{ booking.listing.title }}
        </span>
        <span
          v-if="booking.aleanBookingPacket?.packetName"
          class="mt-1 block text-sm font-medium leading-5 text-secondary-900"
        >
          {{ booking.aleanBookingPacket.packetName }}
        </span>
        <span class="mt-2 flex items-center gap-1 text-xs text-slate-500">
          <UIcon name="i-lucide-map-pin" class="size-[15px]" />
          {{ booking.listing.city }}
        </span>
      </span>
    </span>

    <span
      class="mt-4 flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-slate-50 px-3 py-2.5 text-sm leading-5"
    >
      <UIcon name="i-lucide-calendar" class="size-[18px] text-primary-700" />
      <span>{{ beautifyDates(booking.checkIn) }} - {{ beautifyDates(booking.checkOut) }}</span>
      <span class="text-slate-500">· {{ booking.nightsCount }} ночей</span>
    </span>
    <span class="mt-3 flex w-full items-center gap-2 text-sm text-slate-600">
      <UIcon name="i-lucide-user" class="size-[18px] shrink-0 text-slate-400" />
      <span class="truncate">{{ guestName || 'Гость не указан' }}</span>
    </span>
    <span class="mb-4 mt-2 flex items-center gap-2 text-xs text-slate-500">
      <UIcon name="i-lucide-clock" class="size-4 shrink-0 text-slate-400" />
      <span
        >Создано <time :datetime="booking.createdAt">{{ createdDate }}</time></span
      >
    </span>

    <span
      class="mt-auto flex w-full items-center justify-between gap-3 border-0 border-t border-solid border-slate-100 pt-4"
    >
      <span>
        <span class="block text-xl font-semibold tracking-tight">
          {{
            priceFormatter.format(
              booking.bonusApplied ? booking.totalPriceWithBonus : booking.totalPrice,
            )
          }}
          ₽
        </span>
        <span class="mt-1 block text-xs text-slate-500">
          Предоплата
          {{
            priceFormatter.format(booking.bonusApplied ? booking.prepayWithBonus : booking.prepay)
          }}
          ₽
        </span>
      </span>
      <span class="flex shrink-0 items-center gap-2 text-xs font-medium text-primary-700">
        <span class="hidden sm:inline">Подробнее</span>
        <span
          class="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-100 text-primary-800 transition-colors group-hover:bg-primary-700 group-hover:text-white"
        >
          <UIcon name="i-lucide-arrow-up-right" class="size-[18px]" />
        </span>
      </span>
    </span>
  </button>
</template>
