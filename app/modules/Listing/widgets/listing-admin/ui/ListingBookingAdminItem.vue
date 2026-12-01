<script setup lang="ts">
  import AppModal from '~/common/ui/base/AppModal.vue';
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
    class="group relative flex h-full w-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-2xl border border-solid border-slate-200 bg-white p-4 text-left text-slate-900 shadow-sm transition-[border-color,box-shadow] hover:border-violet-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700 sm:p-5"
    :aria-label="`Открыть бронирование №${booking.id}`"
    aria-haspopup="dialog"
    @click="detailsOpen = true"
  >
    <span class="absolute inset-x-0 top-0 h-1" :class="statusAccent" aria-hidden="true" />
    <span class="mb-4 flex w-full flex-wrap items-center justify-between gap-2">
      <span class="flex items-center gap-2 text-xs font-medium">
        <span class="rounded-md bg-slate-100 px-2 py-1 text-slate-600">№{{ booking.id }}</span>
        <span class="text-primary-700">{{
          listingSourceType === 'ALEAN' ? 'Алеан' : 'Наш объект'
        }}</span>
      </span>
      <UBadge :color="statusColor === 'green' ? 'success' : statusColor === 'red' ? 'error' : statusColor === 'blue' ? 'info' : statusColor === 'grey' ? 'neutral' : 'primary'" variant="soft" size="sm">
        {{ statusText }}
      </UBadge>
    </span>

    <span class="line-clamp-2 text-lg font-semibold leading-6">
      {{ guestName || 'Гость не указан' }}
    </span>
    <span class="mt-2 flex items-center gap-2 text-sm text-slate-500">
      <UIcon name="i-lucide-phone" class="size-4" />
      {{ booking.userPhone || 'Телефон не указан' }}
    </span>

    <span
      class="mt-4 flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-slate-50 px-3 py-2.5 text-sm leading-5"
    >
      <UIcon name="i-lucide-calendar" class="size-[18px] text-primary-700" />
      <span>{{ beautifyDates(booking.checkIn) }} - {{ beautifyDates(booking.checkOut) }}</span>
      <span class="text-slate-500">· {{ booking.nightsCount }} ночей</span>
    </span>
    <span class="mb-4 mt-3 flex items-center gap-2 text-xs text-slate-500">
      <UIcon name="i-lucide-clock" class="size-4 shrink-0 text-slate-400" />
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

  <AppModal v-model:open="detailsOpen" bare modal-class="max-w-[680px] p-0">
    <BookingStayDetails
      :booking="booking"
      :source-type="listingSourceType"
      :show-user-profile="canOpenUser"
      :mobile="isMobile"
      @close="detailsOpen = false"
    >
      <template v-if="canManage" #footer>
        <UButton variant="ghost" color="error" size="sm" @click="deleteConfirmOpen = true">
          Удалить
        </UButton>
        <UButton
          color="primary"
          size="sm"
          class="ml-auto"
          :to="`/admin/bookings/${booking.id}`"
        >
          <template #leading>
            <UIcon name="i-lucide-pencil" class="size-[18px]" />
          </template>
          Редактировать
        </UButton>
      </template>
    </BookingStayDetails>
  </AppModal>

  <AppModal
    v-model:open="deleteConfirmOpen"
    :title="`Удалить бронирование №${booking.id}?`"
    description="Это действие нельзя отменить."
    modal-class="max-w-[420px]"
  >
    <template #footer>
      <div class="flex flex-wrap justify-end gap-3">
        <UButton variant="ghost" color="neutral" @click="deleteConfirmOpen = false">Отмена</UButton>
        <UButton color="error" @click="deleteBooking">Удалить</UButton>
      </div>
    </template>
  </AppModal>
</template>
