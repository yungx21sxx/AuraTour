<script setup lang="ts">
  import { mdiAccountOutline, mdiCalendarMonthOutline } from '@mdi/js';
  import { useBookingQueryUtils } from '~/modules/Booking';
  import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import type {
    BookingDatesState,
    BookingPeopleCount,
  } from '~/modules/Listing/entities/booking/model/checkout.types';

  interface Props {
    bookingDates: BookingDatesState;
    peopleCount: BookingPeopleCount;
  }

  const props = defineProps<Props>();
  const emit = defineEmits<{
    (event: 'open-date-modal'): void;
    (event: 'update:peopleCount', value: BookingPeopleCount): void;
  }>();

  const { beautifyDate } = useBookingQueryUtils();

  const bookingGuests = computed({
    get: () => props.peopleCount,
    set: (value: BookingPeopleCount) => emit('update:peopleCount', value),
  });
</script>

<template>
  <div class="rounded-3xl border border-slate-200 bg-white shadow-sm">
    <div class="p-5">
      <div class="mb-4 text-lg font-semibold text-slate-900">Параметры поездки</div>

      <div class="grid gap-4 md:grid-cols-2">
        <button
          type="button"
          class="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-slate-300"
          @click="emit('open-date-modal')"
        >
          <div class="text-xs uppercase tracking-[0.16em] text-slate-500">Даты</div>
          <div class="mt-2 flex items-center gap-2 text-sm text-slate-900">
            <v-icon :icon="mdiCalendarMonthOutline" size="18" />
            <span v-if="bookingDates.checkIn && bookingDates.checkOut">
              {{ beautifyDate(bookingDates.checkIn) }} -
              {{ beautifyDate(bookingDates.checkOut) }}
            </span>
            <span v-else>Выберите даты проживания</span>
          </div>
        </button>

        <SetGuestSelector v-model:peaple-count="bookingGuests">
          <template #activator="{ activatorProps, describedGroup }">
            <button
              type="button"
              class="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:border-slate-300"
              v-bind="activatorProps"
            >
              <div class="text-xs uppercase tracking-[0.16em] text-slate-500">Гости</div>
              <div class="mt-2 flex items-center gap-2 text-sm text-slate-900">
                <v-icon :icon="mdiAccountOutline" size="18" />
                <span>{{ describedGroup }}</span>
              </div>
            </button>
          </template>
        </SetGuestSelector>
      </div>
    </div>
  </div>
</template>
