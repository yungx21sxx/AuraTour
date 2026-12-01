<script setup lang="ts">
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
        class="rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2 text-left transition hover:border-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
        @click="emit('open-date-modal')"
      >
        <div class="text-sm text-secondary-500">Даты</div>
        <div class="mt-1 flex items-center gap-2 text-base font-medium text-secondary-900">
          <UIcon name="i-lucide-calendar" class="size-[18px]" />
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
            class="rounded-xl border border-neutral-300 bg-neutral-50 px-3 py-2 text-left transition hover:border-primary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
            v-bind="activatorProps"
          >
            <div class="text-sm text-secondary-500">Гости</div>
            <div class="mt-1 flex items-center gap-2 text-base font-medium text-secondary-900">
              <UIcon name="i-lucide-user" class="size-[18px]" />
              <span>{{ describedGroup }}</span>
            </div>
          </button>
        </template>
      </SetGuestSelector>
    </div>
  </div>
</template>
