<script setup lang="ts">
  import 'temporal-polyfill/global';
  import '@schedule-x/theme-default/dist/index.css';
  import type { CalendarApp } from '@schedule-x/calendar';
  import type { ListingBookingItemAdminResponse } from '~/common/types/booking-admin';
  import type { CloseDatesResponse } from '#shared/types/dto/booking.dto';
  import { apiFetch } from '~/common/api/client';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import AppModal from '~/common/ui/base/AppModal.vue';
  import BookingStayDetails from '~/modules/Listing/widgets/listing-admin/ui/BookingStayDetails.vue';
  import { bookingCalendarColors, bookingCalendarId } from '~/modules/Listing/widgets/listing-admin/ui/bookingCalendarColors';

  type CalendarBooking = ListingBookingItemAdminResponse & {
    sourceType?: 'MANUAL' | 'ALEAN' | null;
    aleanRoom?: { RoomCategoryName?: string | null } | null;
  };

  type CalendarEntry =
    | (CalendarBooking & { type: 'BOOKING' })
    | (CloseDatesResponse & { type: 'CLOSED' });

  const { bookings } = defineProps<{
    bookings: ListingBookingItemAdminResponse[];
  }>();

  const { mainListingData } = useListing();
  const { isMobile } = useDevice();
  const { data: closedDatesData } = await useAsyncData<CloseDatesResponse[]>(
    'closed-dates',
    async () => {
      const id = mainListingData.value?.id;
      if (!id) return [];
      return apiFetch(`/api/bookings/closed-dates/${id}`);
    },
  );

  const booking = ref<CalendarBooking | null>(null);
  const closedDateDetails = ref<(CloseDatesResponse & { type: 'CLOSED' }) | null>(null);
  const detailsOpen = ref(false);
  const deleteConfirmOpen = ref(false);
  const calendarApp = shallowRef<CalendarApp | null>(null);
  const ScheduleXCalendar = defineAsyncComponent(() =>
    import('@schedule-x/vue').then((module) => module.ScheduleXCalendar),
  );

  const entries = computed<CalendarEntry[]>(() => [
    ...bookings.map((item) => ({ ...item, type: 'BOOKING' as const })),
    ...(closedDatesData.value ?? []).map((item) => ({ ...item, type: 'CLOSED' as const })),
  ]);

  function plainDate(value: Date | string) {
    const date = value instanceof Date ? value : new Date(value);
    return Temporal.PlainDate.from({
      year: date.getFullYear(),
      month: date.getMonth() + 1,
      day: date.getDate(),
    });
  }

  function scheduleEvents() {
    return entries.value.map((entry) => {
      const start = plainDate(entry.checkIn);
      let end = plainDate(entry.checkOut);
      if (Temporal.PlainDate.compare(end, start) <= 0) end = start.add({ days: 1 });
      const id = entry.type === 'BOOKING' ? `booking-${entry.id}` : `closed-${entry.id}`;
      const title =
        entry.type === 'BOOKING'
          ? `${entry.userName} ${entry.userSurname}`.trim() || 'Бронирование'
          : entry.roomName
            ? `Закрыто · ${entry.roomName}`
            : 'Закрытые даты';

      return {
        id,
        title,
        start,
        end,
        calendarId: entry.type === 'BOOKING' ? bookingCalendarId(entry) : 'CLOSED',
      };
    });
  }

  const entryById = computed(() => new Map(entries.value.map((entry) => {
    const id = entry.type === 'BOOKING' ? `booking-${entry.id}` : `closed-${entry.id}`;
    return [id, entry] as const;
  })));

  function openById(id: string) {
    const entry = entryById.value.get(id);
    if (!entry) return;
    if (entry.type === 'BOOKING') {
      closedDateDetails.value = null;
      booking.value = entry;
    } else {
      booking.value = null;
      closedDateDetails.value = entry;
    }
    detailsOpen.value = true;
  }

  onMounted(async () => {
    const { createCalendar, createViewDay, createViewMonthAgenda, createViewMonthGrid, createViewWeek } =
      await import('@schedule-x/calendar');
    const { translations } = await import('@schedule-x/translations');
    const month = createViewMonthGrid();

    calendarApp.value = createCalendar({
      locale: 'ru-RU',
      translations,
      selectedDate: Temporal.Now.plainDateISO(),
      views: [month, createViewWeek(), createViewMonthAgenda(), createViewDay()],
      defaultView: month.name,
      events: scheduleEvents(),
      calendars: Object.fromEntries(
        bookingCalendarColors.map((item) => [
          item.id,
          tone(item.id, item.main, item.container, item.onContainer),
        ]),
      ),
      callbacks: {
        onEventClick(event) {
          openById(String(event.id));
        },
      },
    });
  });

  watch(entries, () => {
    calendarApp.value?.events.set(scheduleEvents());
  });

  function tone(colorName: string, main: string, container: string, onContainer: string) {
    const colors = { main, container, onContainer };
    return { colorName, lightColors: colors, darkColors: colors };
  }

  async function deleteClosedDates(closedDate: CloseDatesResponse) {
    detailsOpen.value = false;
    await apiFetch(`/api/bookings/closed-dates/${closedDate.id}`, { method: 'DELETE' });
    await refreshNuxtData('closed-dates');
  }

  async function deleteBooking() {
    if (!booking.value) return;
    deleteConfirmOpen.value = false;
    await apiFetch(`/api/bookings/${booking.value.id}`, { method: 'DELETE' });
    detailsOpen.value = false;
    await refreshNuxtData('listing-bookings');
  }
</script>

<template>
  <ClientOnly>
    <div class="sx-vue-calendar-wrapper h-[720px] max-h-[80vh] w-full">
      <ScheduleXCalendar v-if="calendarApp" :calendar-app="calendarApp">
        <template #eventModal />
      </ScheduleXCalendar>
    </div>
  </ClientOnly>

  <AppModal v-model:open="detailsOpen" bare modal-class="max-w-[680px] p-0">
    <BookingStayDetails
      v-if="booking || closedDateDetails"
      :booking="booking"
      :closed-date="closedDateDetails"
      :mobile="isMobile"
      @close="detailsOpen = false"
    >
      <template #footer>
        <template v-if="booking">
          <UButton variant="ghost" color="error" size="sm" @click="deleteConfirmOpen = true">
            Удалить
          </UButton>
          <UButton color="primary" size="sm" class="ml-auto" :to="`/admin/bookings/${booking.id}`">
            <template #leading>
              <UIcon name="i-lucide-pencil" class="size-[18px]" />
            </template>
            Редактировать
          </UButton>
        </template>
        <UButton
          v-else-if="closedDateDetails"
          variant="ghost"
          color="error"
          size="sm"
          @click="deleteClosedDates(closedDateDetails)"
        >
          Удалить период
        </UButton>
      </template>
    </BookingStayDetails>
  </AppModal>

  <AppModal
    v-model:open="deleteConfirmOpen"
    :title="`Удалить бронь №${booking?.id}?`"
    description="Бронь исчезнет из календаря. Вернуть её отсюда нельзя."
    modal-class="max-w-[420px]"
  >
    <template #footer>
      <div class="flex justify-end gap-2">
        <UButton variant="ghost" @click="deleteConfirmOpen = false">Отмена</UButton>
        <UButton color="error" variant="solid" @click="deleteBooking">Удалить</UButton>
      </div>
    </template>
  </AppModal>
</template>
