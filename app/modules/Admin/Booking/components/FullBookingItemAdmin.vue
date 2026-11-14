<script setup lang="ts">
  import {
    mdiAccountOutline,
    mdiBedOutline,
    mdiCalendarMonthOutline,
    mdiCashFast,
    mdiCashLock,
    mdiClose,
    mdiDeleteOutline,
    mdiEmailOutline,
    mdiMapMarker,
    mdiPencil,
    mdiPhoneOutline,
    mdiStarOutline,
    mdiTextBoxOutline,
    mdiTransfer,
    mdiWeatherNight,
  } from '@mdi/js';
  import BtnSecondary from '~/common/ui/base/BtnSecondary.vue';
  import AleanBookingEditModal from '~/common/ui/booking/admin/AleanBookingEditModal.vue';
  import AdminBookingEditModal from '~/modules/Admin/Booking/components/AdminBookingEditModal.vue';
  import BookingAdminCard from '~/modules/Admin/Booking/components/BookingAdminCard.vue';
  import { apiFetch } from '~/common/api/client';
  import type { BookingItemWithListingAdminResponse } from '~/modules/Admin/Booking/types/response.types';
  import {
    beautifyDates,
    getAleanPaymentStatusText,
    getStatusColor,
    getStatusIcon,
    getStatusText,
  } from '~/modules/Admin/Booking/utils';

  const { booking } = defineProps<{
    booking: BookingItemWithListingAdminResponse;
  }>();

  const emit = defineEmits<{
    (e: 'onUpdate'): void;
  }>();

  const deleteConfirmOpen = ref(false);
  const detailsOpen = ref(false);
  const { isMobile } = useDevice();
  const currencyFormatter = new Intl.NumberFormat('ru-RU');
  const bookingSourceType = computed(() => booking.sourceType ?? 'MANUAL');
  const bookingAleanRoom = computed(() => booking.aleanRoom ?? null);
  const bookingListingCid = computed(() => booking.listing.CID ?? null);

  function formatPrice(value?: number | null) {
    return `${currencyFormatter.format(value || 0)} руб.`;
  }

  const deleteBooking = async (bookingId: number) => {
    deleteConfirmOpen.value = false;
    await apiFetch(`/api/bookings/${bookingId}`, {
      method: 'DELETE',
    });
    detailsOpen.value = false;
    emit('onUpdate');
  };

  const bookingCreateOrUpdateModalOpen = ref(false);
  const bookingToUpdate = ref<BookingItemWithListingAdminResponse>(booking);
  const aleanBookingEditModalOpen = ref(false);

  const updateBooking = (booking: BookingItemWithListingAdminResponse) => {
    bookingToUpdate.value = booking;
    bookingCreateOrUpdateModalOpen.value = true;
  };

  const onSaveHandler = async () => {
    bookingCreateOrUpdateModalOpen.value = false;
    aleanBookingEditModalOpen.value = false;
    emit('onUpdate');
  };
</script>

<template>
  <BookingAdminCard :booking="booking" @open="detailsOpen = true" />
  <AdminBookingEditModal
    v-if="bookingCreateOrUpdateModalOpen"
    v-model:is-open="bookingCreateOrUpdateModalOpen"
    :booking-to-update="bookingToUpdate"
    @on-save="onSaveHandler"
  />
  <AleanBookingEditModal
    v-if="aleanBookingEditModalOpen"
    v-model:is-open="aleanBookingEditModalOpen"
    :booking="booking"
    @on-save="onSaveHandler"
  />
  <v-dialog v-model="detailsOpen" max-width="1100" :fullscreen="isMobile" scrollable>
    <div
      class="flex max-h-full min-h-0 flex-col overflow-hidden bg-white"
      :class="isMobile ? 'h-full' : 'rounded-3xl'"
    >
      <v-toolbar class="shrink-0 !bg-white px-2">
        <v-toolbar-title>
          <h2 class="m-0 text-lg font-semibold">Бронирование №{{ booking.id }}</h2>
        </v-toolbar-title>
        <v-btn :icon="mdiClose" aria-label="Закрыть подробности" @click="detailsOpen = false" />
      </v-toolbar>
      <div class="min-h-0 overflow-y-auto p-4 sm:p-6">
        <div
          class="grid w-full grid-cols-1 gap-4 lg:grid-cols-[132px_minmax(0,1fr)_auto] lg:items-start"
        >
          <v-img
            :src="booking.listing?.photo || undefined"
            cover
            class="h-28 w-full rounded-3xl border border-slate-200 bg-slate-100 lg:w-32"
          />

          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <div class="truncate text-lg font-bold text-slate-900">
                {{ booking.listing.title }}
              </div>
              <v-chip size="small" variant="tonal" color="primary">
                {{ bookingSourceType === 'MANUAL' ? 'Наш объект' : 'Алеан' }}
              </v-chip>
              <v-chip v-if="booking.isLandlordCreated" size="small" variant="tonal" color="success">
                Закрыто владельцем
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
                {{ beautifyDates(booking.checkIn) }} - {{ beautifyDates(booking.checkOut) }}
              </v-chip>
              <v-chip size="small" variant="outlined" rounded="lg">
                <template #prepend>
                  <v-icon :icon="mdiWeatherNight" size="16" />
                </template>
                {{ booking.nightsCount }} ночей
              </v-chip>
            </div>

            <div class="mt-3 text-sm text-slate-500">
              Создано: {{ beautifyDates(booking.createdAt) }}
            </div>
          </div>

          <div class="flex flex-col gap-2 lg:min-w-[210px]">
            <div v-if="!booking.aleanPaymentInfo" class="flex justify-start lg:justify-end">
              <v-chip
                v-if="booking.isLandlordCreated"
                :prepend-icon="getStatusIcon('CONFIRMED')"
                :color="getStatusColor('CONFIRMED')"
                rounded="lg"
              >
                Закрыто владельцем
              </v-chip>
              <v-chip
                v-else
                :prepend-icon="getStatusIcon(booking.status)"
                :color="getStatusColor(booking.status)"
                rounded="lg"
              >
                {{ getStatusText(booking.status) }}
              </v-chip>
            </div>
            <div v-else class="flex justify-start lg:justify-end">
              <v-chip color="secondary" variant="tonal" rounded="lg">
                {{ getAleanPaymentStatusText(booking.aleanPaymentInfo?.paymentStatus) }}
              </v-chip>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div class="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3">
                <div class="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Общая цена
                </div>
                <div class="mt-2 text-sm font-bold text-slate-900">
                  {{
                    booking.bonusApplied
                      ? formatPrice(booking.totalPriceWithBonus)
                      : formatPrice(booking.totalPrice)
                  }}
                </div>
              </div>
              <div class="rounded-2xl border border-violet-200 bg-violet-50/80 p-3">
                <div class="text-xs font-semibold uppercase tracking-wide text-violet-700">
                  Предоплата
                </div>
                <div class="mt-2 text-sm font-bold text-slate-900">
                  {{
                    booking.bonusApplied
                      ? formatPrice(booking.prepayWithBonus)
                      : formatPrice(booking.prepay)
                  }}
                </div>
              </div>
            </div>
          </div>
        </div>
        <div class="space-y-6 pt-6">
          <div class="grid grid-cols-1 gap-4 xl:grid-cols-4">
            <div class="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
              <div class="flex items-center gap-3">
                <div
                  class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700"
                >
                  <v-icon :icon="mdiAccountOutline" />
                </div>
                <div>
                  <div class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Гости
                  </div>
                  <div class="mt-1 text-base font-semibold text-slate-900">
                    {{ booking.adults }} взрослых<span v-if="booking.childrens > 0"
                      >, {{ booking.childrens }} детей</span
                    >
                  </div>
                </div>
              </div>
            </div>

            <div class="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
              <div class="flex items-center gap-3">
                <div
                  class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700"
                >
                  <v-icon :icon="mdiBedOutline" />
                </div>
                <div>
                  <div class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Номер
                  </div>
                  <div class="mt-1 text-base font-semibold text-slate-900">
                    {{
                      booking.room
                        ? booking.room.name
                        : bookingAleanRoom?.RoomCategoryName || 'Не указан'
                    }}
                  </div>
                </div>
              </div>
            </div>

            <div class="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
              <div class="flex items-center gap-3">
                <div
                  class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700"
                >
                  <v-icon :icon="mdiCashFast" />
                </div>
                <div>
                  <div class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Менеджер
                  </div>
                  <div class="mt-1 text-base font-semibold text-slate-900">
                    {{ booking.managedBy?.name || 'Не назначен' }}
                  </div>
                </div>
              </div>
            </div>

            <div class="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
              <div class="flex items-center gap-3">
                <div
                  class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700"
                >
                  <v-icon :icon="mdiStarOutline" />
                </div>
                <div>
                  <div class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Бонусы
                  </div>
                  <div class="mt-1 text-base font-semibold text-slate-900">
                    {{
                      booking.bonusApplied
                        ? `${booking.bonusAppliedCount} использовано`
                        : 'Не применялись'
                    }}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <v-card class="rounded-3xl border border-slate-200 bg-white shadow-sm" elevation="0">
              <v-card-text class="p-5">
                <div class="mb-4 text-base font-semibold text-slate-900">Контакты и детали</div>

                <v-list class="bg-transparent" density="compact">
                  <v-list-item class="rounded-2xl">
                    <template #prepend>
                      <v-icon :icon="mdiAccountOutline" class="text-slate-400" />
                    </template>
                    <v-list-item-title>
                      {{
                        booking.user
                          ? `${booking.user.name} ${booking.user.surname}`
                          : `${booking.userName} ${booking?.userSurname || ''}`
                      }}
                    </v-list-item-title>
                    <v-list-item-subtitle>Пользователь</v-list-item-subtitle>
                  </v-list-item>

                  <v-list-item class="rounded-2xl">
                    <template #prepend>
                      <v-icon :icon="mdiPhoneOutline" class="text-slate-400" />
                    </template>
                    <v-list-item-title>{{ booking.userPhone }}</v-list-item-title>
                    <v-list-item-subtitle>Телефон</v-list-item-subtitle>
                  </v-list-item>

                  <v-list-item v-if="booking?.userEmail" class="rounded-2xl">
                    <template #prepend>
                      <v-icon :icon="mdiEmailOutline" class="text-slate-400" />
                    </template>
                    <v-list-item-title>{{ booking?.userEmail }}</v-list-item-title>
                    <v-list-item-subtitle>Email</v-list-item-subtitle>
                  </v-list-item>

                  <v-list-item class="rounded-2xl">
                    <template #prepend>
                      <v-icon :icon="mdiWeatherNight" class="text-slate-400" />
                    </template>
                    <v-list-item-title>{{ booking.nightsCount }}</v-list-item-title>
                    <v-list-item-subtitle>Количество ночей</v-list-item-subtitle>
                  </v-list-item>

                  <v-list-item v-if="booking.transfer" class="rounded-2xl">
                    <template #prepend>
                      <v-icon :icon="mdiTransfer" class="text-slate-400" />
                    </template>
                    <v-list-item-title>Да</v-list-item-title>
                    <v-list-item-subtitle>Трансфер</v-list-item-subtitle>
                  </v-list-item>

                  <v-list-item v-if="booking.comment" class="rounded-2xl">
                    <template #prepend>
                      <v-icon :icon="mdiTextBoxOutline" class="text-slate-400" />
                    </template>
                    <v-list-item-title class="whitespace-normal">{{
                      booking.comment
                    }}</v-list-item-title>
                    <v-list-item-subtitle>Комментарий</v-list-item-subtitle>
                  </v-list-item>

                  <v-list-item
                    v-if="booking.transfer && booking.transferComment"
                    class="rounded-2xl"
                  >
                    <template #prepend>
                      <v-icon :icon="mdiTransfer" class="text-slate-400" />
                    </template>
                    <v-list-item-title class="whitespace-normal">{{
                      booking.transferComment
                    }}</v-list-item-title>
                    <v-list-item-subtitle>Комментарий к трансферу</v-list-item-subtitle>
                  </v-list-item>
                </v-list>
              </v-card-text>
            </v-card>

            <v-card class="rounded-3xl border border-slate-200 bg-white shadow-sm" elevation="0">
              <v-card-text class="p-5">
                <div class="mb-4 text-base font-semibold text-slate-900">Оплата</div>

                <div class="space-y-3">
                  <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div class="flex items-center justify-between gap-3">
                      <div class="flex items-center gap-3">
                        <v-icon :icon="mdiCashFast" class="text-emerald-600" />
                        <div>
                          <div class="text-sm text-slate-500">Общая цена</div>
                          <div class="text-lg font-semibold text-slate-900">
                            {{
                              booking.bonusApplied
                                ? formatPrice(booking.totalPriceWithBonus)
                                : formatPrice(booking.totalPrice)
                            }}
                          </div>
                        </div>
                      </div>

                      <div v-if="booking.bonusApplied" class="line-through text-sm text-slate-400">
                        {{ formatPrice(booking.totalPrice) }}
                      </div>
                    </div>
                  </div>

                  <div class="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                    <div class="flex items-center justify-between gap-3">
                      <div class="flex items-center gap-3">
                        <v-icon :icon="mdiCashLock" class="text-violet-600" />
                        <div>
                          <div class="text-sm text-slate-500">Предоплата</div>
                          <div class="text-lg font-semibold text-slate-900">
                            {{
                              booking.bonusApplied
                                ? formatPrice(booking.prepayWithBonus)
                                : formatPrice(booking.prepay)
                            }}
                          </div>
                        </div>
                      </div>

                      <div v-if="booking.bonusApplied" class="line-through text-sm text-slate-400">
                        {{ formatPrice(booking.prepay) }}
                      </div>
                    </div>
                  </div>

                  <div
                    v-if="booking.bonusApplied"
                    class="rounded-2xl border border-amber-200 bg-amber-50 p-4"
                  >
                    <div class="text-sm text-amber-700">Использовано бонусов</div>
                    <div class="mt-1 text-lg font-semibold text-slate-900">
                      {{ booking.bonusAppliedCount }}
                    </div>
                  </div>
                </div>
              </v-card-text>
            </v-card>
          </div>

          <v-card
            v-if="booking.user"
            class="rounded-3xl border border-slate-200 bg-white shadow-sm"
            elevation="0"
          >
            <v-card-text class="p-5">
              <div class="mb-4 text-base font-semibold text-slate-900">
                Информация о пользователе
              </div>

              <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div class="rounded-2xl bg-slate-50 p-4">
                  <div class="text-sm text-slate-500">Пользователь</div>
                  <div class="mt-1 font-semibold text-slate-900">
                    {{ booking.user.name }} {{ booking.user.surname }}
                  </div>
                </div>
                <div class="rounded-2xl bg-slate-50 p-4">
                  <div class="text-sm text-slate-500">Телефон</div>
                  <div class="mt-1 font-semibold text-slate-900">{{ booking.user.phone }}</div>
                </div>
                <div class="rounded-2xl bg-slate-50 p-4">
                  <div class="text-sm text-slate-500">Email</div>
                  <div class="mt-1 font-semibold text-slate-900">{{ booking.user.email }}</div>
                </div>
                <div class="rounded-2xl bg-slate-50 p-4">
                  <div class="text-sm text-slate-500">Бонусные баллы</div>
                  <div class="mt-1 font-semibold text-slate-900">
                    {{ booking.user.bonusPoints }}
                  </div>
                </div>
              </div>

              <v-btn class="mt-4" rounded="xl" :href="`/admin/user/${booking.user.id}`">
                Профиль пользователя
              </v-btn>
            </v-card-text>
          </v-card>

          <div class="flex flex-wrap gap-3 border-t border-slate-200 pt-4">
            <BtnSecondary
              :href="
                bookingSourceType === 'MANUAL'
                  ? `/listing/${booking.listing.id}`
                  : `/hotel/${bookingListingCid}`
              "
            >
              Страница объекта
            </BtnSecondary>

            <BtnSecondary
              v-if="bookingSourceType === 'MANUAL'"
              :prepend-icon="mdiPencil"
              @click="updateBooking(booking)"
            >
              Редактировать
            </BtnSecondary>
            <BtnSecondary
              v-else
              :prepend-icon="mdiPencil"
              @click="aleanBookingEditModalOpen = true"
            >
              Редактировать
            </BtnSecondary>

            <v-btn
              variant="elevated"
              color="red"
              rounded="xl"
              :prepend-icon="mdiDeleteOutline"
              @click="deleteConfirmOpen = true"
            >
              Удалить
            </v-btn>
          </div>

          <v-dialog v-model="deleteConfirmOpen" max-width="420">
            <div class="rounded-2xl bg-white p-6">
              <h3 class="m-0 text-lg font-semibold text-slate-900">
                Удалить бронирование №{{ booking.id }}?
              </h3>
              <p class="mb-6 mt-2 text-sm text-slate-500">Это действие нельзя отменить.</p>
              <div class="flex flex-wrap justify-end gap-3">
                <v-btn variant="text" @click="deleteConfirmOpen = false">Отмена</v-btn>
                <v-btn color="red" variant="flat" @click="deleteBooking(booking.id)">
                  Удалить
                </v-btn>
              </div>
            </div>
          </v-dialog>
        </div>
      </div>
    </div>
  </v-dialog>
</template>
