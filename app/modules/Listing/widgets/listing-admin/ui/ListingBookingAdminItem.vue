<script setup lang="ts">
  import {
    mdiArrowTopRight,
    mdiCalendarMonthOutline,
    mdiClockOutline,
    mdiPencil,
    mdiPhoneOutline,
  } from '@mdi/js';
  import type { ListingBookingItemAdminResponse } from '~/common/types/booking-admin';
  import {
    beautifyDates,
    getAleanPaymentStatusText,
    getStatusColor,
    getStatusText,
  } from '~/modules/Admin/Booking/utils';
  import BookingStayDetails from '~/modules/Listing/widgets/listing-admin/ui/BookingStayDetails.vue';
  import { apiFetch } from '~/common/api/client';

  const { booking, listingSourceType, canManage, canOpenUser } = defineProps<{
    booking: ListingBookingItemAdminResponse;
    listingSourceType: 'MANUAL' | 'ALEAN' | null;
    canManage: boolean;
    canOpenUser: boolean;
  }>();

  const emit = defineEmits<{
    updated: [];
  }>();

  const { isMobile } = useDevice();
  const detailsOpen = ref(false);
  const deleteConfirmOpen = ref(false);

  const priceFormatter = new Intl.NumberFormat('ru-RU');
  const createdDateFormatter = new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });

  const guestName = computed(() =>
    booking.user
      ? [booking.user.name, booking.user.surname].filter(Boolean).join(' ')
      : [booking.userName, booking.userSurname].filter(Boolean).join(' '),
  );
  const createdDate = computed(() => createdDateFormatter.format(new Date(booking.createdAt)));
  const statusText = computed(() => {
    if (booking.isLandlordCreated) return 'Закрыто владельцем';
    if (booking.aleanPaymentInfo) {
      return getAleanPaymentStatusText(booking.aleanPaymentInfo.paymentStatus);
    }
    return getStatusText(booking.status);
  });
  const statusColor = computed(() => {
    if (booking.isLandlordCreated) return 'green';
    if (booking.aleanPaymentInfo) return 'secondary';
    return getStatusColor(booking.status);
  });
  const statusAccent = computed(
    () =>
      ({
        orange: 'bg-amber-400',
        green: 'bg-emerald-400',
        red: 'bg-rose-400',
        blue: 'bg-sky-400',
        secondary: 'bg-violet-400',
        grey: 'bg-slate-300',
      })[statusColor.value],
  );
  async function deleteBooking() {
    deleteConfirmOpen.value = false;
    await apiFetch(`/api/bookings/${booking.id}`, {
      method: 'DELETE',
    });
    detailsOpen.value = false;
    emit('updated');
  }
</script>

<template>
  <button
    type="button"
    class="group relative flex h-full w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border border-solid border-slate-200 bg-white p-4 text-left text-slate-900 shadow-sm transition-[border-color,box-shadow] hover:border-violet-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary sm:p-5"
    :aria-label="`Открыть бронирование №${booking.id}`"
    aria-haspopup="dialog"
    @click="detailsOpen = true"
  >
    <span class="absolute inset-x-0 top-0 h-1" :class="statusAccent" aria-hidden="true" />
    <span class="mb-4 flex w-full flex-wrap items-center justify-between gap-2">
      <span class="flex items-center gap-2 text-xs font-medium">
        <span class="rounded-md bg-slate-100 px-2 py-1 text-slate-600">№{{ booking.id }}</span>
        <span class="text-md3-primary">{{
          listingSourceType === 'ALEAN' ? 'Алеан' : 'Наш объект'
        }}</span>
      </span>
      <v-chip :color="statusColor" variant="tonal" size="small">
        {{ statusText }}
      </v-chip>
    </span>

    <span class="line-clamp-2 text-lg font-semibold leading-6">
      {{ guestName || 'Гость не указан' }}
    </span>
    <span class="mt-2 flex items-center gap-2 text-sm text-slate-500">
      <v-icon :icon="mdiPhoneOutline" size="16" />
      {{ booking.userPhone || 'Телефон не указан' }}
    </span>

    <span
      class="mt-4 flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-slate-50 px-3 py-2.5 text-sm leading-5"
    >
      <v-icon :icon="mdiCalendarMonthOutline" size="18" class="text-md3-primary" />
      <span>{{ beautifyDates(booking.checkIn) }} - {{ beautifyDates(booking.checkOut) }}</span>
      <span class="text-slate-500">· {{ booking.nightsCount }} ночей</span>
    </span>
    <span class="mb-4 mt-3 flex items-center gap-2 text-xs text-slate-500">
      <v-icon :icon="mdiClockOutline" size="16" class="shrink-0 text-slate-400" />
      <span
        >Создано <time :datetime="String(booking.createdAt)">{{ createdDate }}</time></span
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
      <span class="flex shrink-0 items-center gap-2 text-xs font-medium text-md3-primary">
        <span class="hidden sm:inline">Подробнее</span>
        <span
          class="flex h-9 w-9 items-center justify-center rounded-xl bg-md3-primaryContainer text-md3-onPrimaryContainer transition-colors group-hover:bg-md3-primary group-hover:text-white"
        >
          <v-icon :icon="mdiArrowTopRight" size="18" />
        </span>
      </span>
    </span>
  </button>

  <v-dialog
    v-model="detailsOpen"
    max-width="680"
    :fullscreen="isMobile"
    scrollable
    :aria-label="`Бронь №${booking.id}`"
  >
    <BookingStayDetails
      :booking="booking"
      :source-type="listingSourceType"
      :show-user-profile="canOpenUser"
      :mobile="isMobile"
      @close="detailsOpen = false"
    >
      <template v-if="canManage" #footer>
        <v-btn variant="text" color="red" size="small" @click="deleteConfirmOpen = true">
          Удалить
        </v-btn>
        <v-btn
          color="primary"
          variant="flat"
          size="small"
          class="ml-auto"
          :prepend-icon="mdiPencil"
          :to="`/admin/bookings/${booking.id}`"
        >
          Редактировать
        </v-btn>
      </template>
    </BookingStayDetails>
  </v-dialog>

  <v-dialog v-model="deleteConfirmOpen" max-width="420">
    <div class="rounded-2xl bg-white p-6">
      <h3 class="m-0 text-lg font-semibold text-slate-900">
        Удалить бронирование №{{ booking.id }}?
      </h3>
      <p class="mb-6 mt-2 text-sm text-slate-500">Это действие нельзя отменить.</p>
      <div class="flex flex-wrap justify-end gap-3">
        <v-btn variant="text" @click="deleteConfirmOpen = false">Отмена</v-btn>
        <v-btn color="red" variant="flat" @click="deleteBooking">Удалить</v-btn>
      </div>
    </div>
  </v-dialog>
</template>
