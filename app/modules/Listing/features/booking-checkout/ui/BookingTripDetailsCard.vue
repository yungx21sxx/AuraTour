<script setup lang="ts">
  import { mdiAccountOutline, mdiCalendarMonthOutline } from '@mdi/js';
  import { useBookingQueryUtils } from '~/common/lib/useBookingQueryUtils';
  import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import type {
    BookingDatesState,
    BookingPeopleCount,
  } from '~/modules/Listing/entities/booking/model/checkout.types';

  interface Props {
    bookingDates: BookingDatesState;
    peopleCount: BookingPeopleCount;
    compact?: boolean;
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
  <div>
    <div class="mb-3 text-base font-semibold text-[#1b1b21]">Даты и гости</div>

    <div class="grid md:grid-cols-2" :class="compact ? 'gap-2' : 'gap-3'">
      <button
        type="button"
        class="rounded-xl border border-md3-outlineVariant bg-md3-surfaceContainerLow px-3 py-3 text-left transition hover:border-md3-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary"
        @click="emit('open-date-modal')"
      >
        <div class="text-sm text-md3-onSurfaceVariant">Даты</div>
        <div class="mt-1 flex items-center gap-2 text-base font-medium text-md3-onSurface">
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
            class="rounded-xl border border-md3-outlineVariant bg-md3-surfaceContainerLow px-3 py-3 text-left transition hover:border-md3-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary"
            v-bind="activatorProps"
          >
            <div class="text-sm text-md3-onSurfaceVariant">Гости</div>
            <div class="mt-1 flex items-center gap-2 text-base font-medium text-md3-onSurface">
              <v-icon :icon="mdiAccountOutline" size="18" />
              <span>{{ describedGroup }}</span>
            </div>
          </button>
        </template>
      </SetGuestSelector>
    </div>
  </div>
</template>
