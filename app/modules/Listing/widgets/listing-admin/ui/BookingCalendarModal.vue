<script setup lang="ts">
  import {
    mdiCancel,
    mdiCheckCircle,
    mdiCheckCircleOutline,
    mdiChevronLeft,
    mdiChevronRight,
    mdiClockOutline,
    mdiClose,
    mdiHelpCircle,
    mdiMenuDown,
    mdiPencil,
  } from '@mdi/js';
  import type { ListingBookingItemAdminResponse } from '~/common/types/booking-admin';
  import type { CloseDatesResponse } from '#shared/types/dto/booking.dto';
  import { apiFetch } from '~/common/api/client';
  import BookingStayDetails from '~/modules/Listing/widgets/listing-admin/ui/BookingStayDetails.vue';

  type CalendarBooking = ListingBookingItemAdminResponse & {
    sourceType?: 'MANUAL' | 'ALEAN' | null;
    aleanRoom?: { RoomCategoryName?: string | null } | null;
    childrenAges?: number[] | null;
    isAdminCreated?: boolean;
  };

  interface LocalBookingItemAdminResponse extends CalendarBooking {
    type: 'BOOKING';
  }

  interface LocalCloseDatesResponse extends CloseDatesResponse {
    type: 'CLOSED';
  }

  type CalendarEntry = LocalBookingItemAdminResponse | LocalCloseDatesResponse;
  type CalendarView = 'month' | 'week' | 'day' | '4day';
  type BookingCalendarEvent = {
    name: string;
    start: Date;
    end: Date;
    color: string;
    timed: false;
    entry: CalendarEntry;
  };
  type CalendarExpose = {
    title: string;
    prev: () => void;
    next: () => void;
  };

  const isOpen = defineModel<boolean>('isOpen');

  const { bookings, closedDates } = defineProps<{
    bookings: ListingBookingItemAdminResponse[];
    closedDates: CloseDatesResponse[];
  }>();
  const { isMobile } = useDevice();

  const bookingsAndClosedDates = computed<CalendarEntry[]>(() => {
    return [
      ...bookings.map((i) => ({ ...i, type: 'BOOKING' as const })),
      ...closedDates.map((i) => ({ ...i, type: 'CLOSED' as const })),
    ];
  });

  const calendar = ref<CalendarExpose | null>(null);
  const focus = ref('');
  const type = ref<CalendarView>('month');
  const typeToLabel: Record<CalendarView, string> = {
    month: 'Месяц',
    week: 'Неделя',
    day: 'День',
    '4day': '4 дня',
  };

  function toCalendarDate(value: Date | string) {
    return value instanceof Date ? value : new Date(value);
  }

  const events = computed<BookingCalendarEvent[]>(() => {
    return bookingsAndClosedDates.value.map((entry) => {
      if (entry.type === 'BOOKING') {
        const guestName = `${entry.userName} ${entry.userSurname}`.trim();
        return {
          name: guestName || 'Бронирование',
          start: toCalendarDate(entry.checkIn),
          end: toCalendarDate(entry.checkOut),
          color: getStatusColor(entry.status),
          timed: false,
          entry,
        };
      }

      return {
        name: entry.roomName ? `Закрыто · ${entry.roomName}` : 'Закрытые даты',
        start: toCalendarDate(entry.checkIn),
        end: toCalendarDate(entry.checkOut),
        color: 'grey',
        timed: false,
        entry,
      };
    });
  });

  function getEventColor(event: BookingCalendarEvent) {
    return event.color;
  }

  function setToday() {
    focus.value = '';
  }

  function prev() {
    calendar.value?.prev();
  }

  function next() {
    calendar.value?.next();
  }

  function viewDay(_nativeEvent: Event, day: { date?: string }) {
    if (!day.date) return;
    focus.value = day.date;
    type.value = 'day';
  }

  const booking = ref<CalendarBooking | null>(null);
  const closedDateDetails = ref<LocalCloseDatesResponse | null>(null);
  const detailsOpen = ref(false);
  const deleteConfirmOpen = ref(false);

  function showEvent(nativeEvent: Event, payload: { event: BookingCalendarEvent }) {
    nativeEvent.stopPropagation();
    const entry = payload.event.entry;
    if (entry.type === 'BOOKING') {
      closedDateDetails.value = null;
      booking.value = entry;
    } else {
      booking.value = null;
      closedDateDetails.value = entry;
    }
    detailsOpen.value = true;
  }

  function getStatusIcon(status: string) {
    switch (status) {
      case 'PENDING':
        return mdiClockOutline;
      case 'CONFIRMED':
        return mdiCheckCircleOutline;
      case 'CANCELLED':
        return mdiCancel;
      case 'COMPLETED':
        return mdiCheckCircle;
      default:
        return mdiHelpCircle;
    }
  }

  function getStatusColor(status: string) {
    switch (status) {
      case 'PENDING':
        return 'grey';
      case 'CONFIRMED':
        return 'green';
      case 'CANCELLED':
        return 'red';
      case 'COMPLETED':
        return 'blue';
      default:
        return 'grey';
    }
  }

  const deleteClosedDates = async (closedDate: CloseDatesResponse) => {
    detailsOpen.value = false;
    await apiFetch(`/api/bookings/closed-dates/${closedDate.id}`, {
      method: 'DELETE',
    });
    await refreshNuxtData('closed-dates');
  };

  const deleteBooking = async () => {
    if (!booking.value) return;
    deleteConfirmOpen.value = false;
    await apiFetch(`/api/bookings/${booking.value.id}`, {
      method: 'DELETE',
    });
    detailsOpen.value = false;
    await refreshNuxtData('listing-bookings');
  };
</script>

<template>
  <v-dialog v-model="isOpen" fullscreen>
    <v-card>
      <v-toolbar>
        <v-btn :icon="mdiClose" @click="isOpen = false"></v-btn>
        <v-toolbar-title>Календарь бронирований</v-toolbar-title>
      </v-toolbar>
      <div class="mt-4">
        <div class="wrapper overflow-visible overflow-y-scroll">
          <div class="space-x-2 flex flex-nowrap">
            <v-chip
              :prepend-icon="getStatusIcon('PENDING')"
              :color="getStatusColor('PENDING')"
              class="w-fit"
              block
              >В ожидании</v-chip
            >
            <v-chip
              :prepend-icon="getStatusIcon('CONFIRMED')"
              :color="getStatusColor('CONFIRMED')"
              block
              >Подтверждено</v-chip
            >
            <v-chip
              :prepend-icon="getStatusIcon('CANCELLED')"
              :color="getStatusColor('CANCELLED')"
              block
              >Отменено</v-chip
            >
            <v-chip
              :prepend-icon="getStatusIcon('COMPLETED')"
              :color="getStatusColor('COMPLETED')"
              block
              >Завершено</v-chip
            >
          </div>
          <p class="text-slate-600 text-sm mt-4">
            Полоса на датах — бронь или закрытый период. Нажмите на неё, чтобы открыть карточку.
          </p>
          <v-divider class="my-4"></v-divider>
          <v-sheet>
            <v-toolbar flat density="comfortable" class="px-2">
              <v-btn class="me-4" color="grey-darken-2" variant="outlined" @click="setToday">
                Сегодня
              </v-btn>
              <v-btn color="grey-darken-2" size="small" variant="text" icon @click="prev">
                <v-icon size="small" :icon="mdiChevronLeft" />
              </v-btn>
              <v-btn color="grey-darken-2" size="small" variant="text" icon @click="next">
                <v-icon size="small" :icon="mdiChevronRight" />
              </v-btn>
              <v-toolbar-title v-if="calendar" class="text-capitalize">
                {{ calendar.title }}
              </v-toolbar-title>
              <v-spacer />
              <v-menu location="bottom end">
                <template #activator="{ props }">
                  <v-btn color="grey-darken-2" variant="outlined" v-bind="props">
                    <span>{{ typeToLabel[type] }}</span>
                    <v-icon end :icon="mdiMenuDown" />
                  </v-btn>
                </template>
                <v-list>
                  <v-list-item @click="type = 'day'">
                    <v-list-item-title>День</v-list-item-title>
                  </v-list-item>
                  <v-list-item @click="type = 'week'">
                    <v-list-item-title>Неделя</v-list-item-title>
                  </v-list-item>
                  <v-list-item @click="type = 'month'">
                    <v-list-item-title>Месяц</v-list-item-title>
                  </v-list-item>
                  <v-list-item @click="type = '4day'">
                    <v-list-item-title>4 дня</v-list-item-title>
                  </v-list-item>
                </v-list>
              </v-menu>
            </v-toolbar>
          </v-sheet>
          <v-sheet class="calendar-sheet">
            <v-calendar
              ref="calendar"
              v-model="focus"
              :events="events"
              :event-color="getEventColor"
              :type="type"
              color="primary"
              locale="ru"
              first-day-of-week="1"
              event-more-text="ещё {0}"
              @click:date="viewDay"
              @click:event="showEvent"
              @click:more="viewDay"
            />
          </v-sheet>
        </div>
      </div>
    </v-card>
  </v-dialog>
  <v-dialog
    v-model="detailsOpen"
    max-width="680"
    :fullscreen="isMobile"
    scrollable
    :aria-label="booking ? `Бронь №${booking.id}` : 'Закрытые даты'"
  >
    <BookingStayDetails
      v-if="booking || closedDateDetails"
      :booking="booking"
      :closed-date="closedDateDetails"
      :mobile="isMobile"
      @close="detailsOpen = false"
    >
      <template #footer>
        <template v-if="booking">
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
        <v-btn
          v-else-if="closedDateDetails"
          variant="text"
          color="red"
          size="small"
          @click="deleteClosedDates(closedDateDetails)"
        >
          Удалить период
        </v-btn>
      </template>
    </BookingStayDetails>
  </v-dialog>
  <v-dialog v-model="deleteConfirmOpen" max-width="420">
    <div class="confirm">
      <h3>Удалить бронь №{{ booking?.id }}?</h3>
      <p>Бронь исчезнет из календаря. Вернуть её отсюда нельзя.</p>
      <div class="confirm__actions">
        <v-btn variant="text" @click="deleteConfirmOpen = false">Отмена</v-btn>
        <v-btn color="error" variant="flat" @click="deleteBooking">Удалить</v-btn>
      </div>
    </div>
  </v-dialog>
</template>

<style scoped lang="scss">
  .calendar-sheet {
    height: min(720px, calc(100vh - 280px));
    min-height: 480px;
  }

  .calendar-sheet :deep(.v-calendar) {
    height: 100%;
  }

  .confirm {
    padding: 24px;
    background: #fff;
    border-radius: 20px;
  }

  .confirm h3 {
    margin: 0;
    font-size: 1.125rem;
    font-weight: 600;
  }

  .confirm p {
    margin: 8px 0 24px;
    color: #5b5d72;
    font-size: 0.875rem;
  }

  .confirm__actions {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
  }
</style>
