<script setup lang="ts">
  import {
    mdiAccountOutline,
    mdiArrowTopRight,
    mdiBedOutline,
    mdiCalendarMonthOutline,
    mdiCashFast,
    mdiCashLock,
    mdiClockOutline,
    mdiClose,
    mdiDeleteOutline,
    mdiEmailOutline,
    mdiPencil,
    mdiPhoneOutline,
    mdiStarOutline,
    mdiTextBoxOutline,
    mdiTransfer,
    mdiWeatherNight,
  } from '@mdi/js';
  import type { ListingBookingItemAdminResponse } from '~/common/types/booking-admin';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import BtnSecondary from '~/common/ui/base/BtnSecondary.vue';
  import AleanBookingEditModal from '~/common/ui/booking/admin/AleanBookingEditModal.vue';
  import type { BookingItemWithListingAdminResponse } from '~/modules/Admin/Booking/types/response.types';
  import {
    beautifyDates,
    getAleanPaymentStatusText,
    getStatusColor,
    getStatusIcon,
    getStatusText,
  } from '~/modules/Admin/Booking/utils';
  import BookingCreateOrUpdateModal from '~/modules/Listing/features/booking-management/ui/BookingCreateOrUpdateModal.vue';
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
  const bookingCreateOrUpdateModalOpen = ref(false);
  const aleanBookingEditModalOpen = ref(false);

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
  const roomName = computed(
    () => booking.room?.name || booking.aleanBookingPacket?.placingName || 'Не указан',
  );

  function formatPrice(value?: number | null) {
    return `${priceFormatter.format(value || 0)} руб.`;
  }

  async function deleteBooking() {
    deleteConfirmOpen.value = false;
    await apiFetch(`/api/bookings/${booking.id}`, {
      method: 'DELETE',
    });
    detailsOpen.value = false;
    emit('updated');
  }

  async function onSaveHandler() {
    bookingCreateOrUpdateModalOpen.value = false;
    aleanBookingEditModalOpen.value = false;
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

  <BookingCreateOrUpdateModal
    v-if="bookingCreateOrUpdateModalOpen"
    v-model:is-open="bookingCreateOrUpdateModalOpen"
    :booking-to-update="booking"
    @on-save="onSaveHandler"
  />
  <AleanBookingEditModal
    v-if="aleanBookingEditModalOpen"
    v-model:is-open="aleanBookingEditModalOpen"
    :booking="booking as unknown as BookingItemWithListingAdminResponse"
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
        <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2">
              <div class="truncate text-lg font-bold text-slate-900">
                {{ guestName || 'Гость не указан' }}
              </div>
              <v-chip size="small" variant="tonal" color="primary">
                {{ listingSourceType === 'ALEAN' ? 'Алеан' : 'Наш объект' }}
              </v-chip>
              <v-chip v-if="booking.isLandlordCreated" size="small" variant="tonal" color="success">
                Закрыто владельцем
              </v-chip>
            </div>

            <div class="mt-3 flex flex-wrap gap-2">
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
              <v-chip size="small" variant="outlined" rounded="lg">
                <template #prepend>
                  <v-icon :icon="mdiAccountOutline" size="16" />
                </template>
                {{ booking.adults }} взрослых<template v-if="booking.childrens > 0"
                  >, {{ booking.childrens }} детей</template
                >
              </v-chip>
            </div>

            <div class="mt-3 text-sm text-slate-500">
              Создано: {{ beautifyDates(booking.createdAt) }}
            </div>
          </div>

          <div class="flex flex-col gap-2 lg:min-w-[210px]">
            <div v-if="!booking.aleanPaymentInfo" class="flex justify-start lg:justify-end">
              <v-chip
                :prepend-icon="
                  getStatusIcon(booking.isLandlordCreated ? 'CONFIRMED' : booking.status)
                "
                :color="statusColor"
                rounded="lg"
              >
                {{ statusText }}
              </v-chip>
            </div>
            <div v-else class="flex justify-start lg:justify-end">
              <v-chip color="secondary" variant="tonal" rounded="lg">
                {{ statusText }}
              </v-chip>
            </div>

            <div class="grid grid-cols-2 gap-2">
              <div class="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3">
                <div class="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                  Общая цена
                </div>
                <div class="mt-2 text-sm font-bold text-slate-900">
                  {{
                    formatPrice(
                      booking.bonusApplied ? booking.totalPriceWithBonus : booking.totalPrice,
                    )
                  }}
                </div>
              </div>
              <div class="rounded-2xl border border-violet-200 bg-violet-50/80 p-3">
                <div class="text-xs font-semibold uppercase tracking-wide text-violet-700">
                  Предоплата
                </div>
                <div class="mt-2 text-sm font-bold text-slate-900">
                  {{ formatPrice(booking.bonusApplied ? booking.prepayWithBonus : booking.prepay) }}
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
                  <div class="mt-1 text-base font-semibold text-slate-900">{{ roomName }}</div>
                </div>
              </div>
            </div>

            <div class="rounded-3xl border border-slate-200 bg-slate-50/80 p-4">
              <div class="flex items-center gap-3">
                <div
                  class="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700"
                >
                  <v-icon :icon="mdiPhoneOutline" />
                </div>
                <div>
                  <div class="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Телефон
                  </div>
                  <div class="mt-1 text-base font-semibold text-slate-900">
                    {{ booking.userPhone || 'Не указан' }}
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
                    <v-list-item-title>{{ guestName || 'Не указан' }}</v-list-item-title>
                    <v-list-item-subtitle>Гость</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item class="rounded-2xl">
                    <template #prepend>
                      <v-icon :icon="mdiPhoneOutline" class="text-slate-400" />
                    </template>
                    <v-list-item-title>{{ booking.userPhone || 'Не указан' }}</v-list-item-title>
                    <v-list-item-subtitle>Телефон</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item v-if="booking.userEmail" class="rounded-2xl">
                    <template #prepend>
                      <v-icon :icon="mdiEmailOutline" class="text-slate-400" />
                    </template>
                    <v-list-item-title>{{ booking.userEmail }}</v-list-item-title>
                    <v-list-item-subtitle>Email</v-list-item-subtitle>
                  </v-list-item>
                  <v-list-item class="rounded-2xl">
                    <template #prepend>
                      <v-icon :icon="mdiBedOutline" class="text-slate-400" />
                    </template>
                    <v-list-item-title>{{ roomName }}</v-list-item-title>
                    <v-list-item-subtitle>Номер</v-list-item-subtitle>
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
                              formatPrice(
                                booking.bonusApplied
                                  ? booking.totalPriceWithBonus
                                  : booking.totalPrice,
                              )
                            }}
                          </div>
                        </div>
                      </div>
                      <div v-if="booking.bonusApplied" class="text-sm text-slate-400 line-through">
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
                              formatPrice(
                                booking.bonusApplied ? booking.prepayWithBonus : booking.prepay,
                              )
                            }}
                          </div>
                        </div>
                      </div>
                      <div v-if="booking.bonusApplied" class="text-sm text-slate-400 line-through">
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
                  <div class="mt-1 font-semibold text-slate-900">
                    {{ booking.user.phone || 'Не указан' }}
                  </div>
                </div>
                <div class="rounded-2xl bg-slate-50 p-4">
                  <div class="text-sm text-slate-500">Email</div>
                  <div class="mt-1 font-semibold text-slate-900">
                    {{ booking.user.email || 'Не указан' }}
                  </div>
                </div>
                <div class="rounded-2xl bg-slate-50 p-4">
                  <div class="text-sm text-slate-500">Бонусные баллы</div>
                  <div class="mt-1 font-semibold text-slate-900">
                    {{ booking.user.bonusPoints }}
                  </div>
                </div>
              </div>
              <BtnPrimary v-if="canOpenUser" :href="`/admin/user/${booking.user.id}`" class="mt-4">
                Профиль пользователя
              </BtnPrimary>
            </v-card-text>
          </v-card>

          <div v-if="canManage" class="flex flex-wrap gap-3 border-t border-slate-200 pt-4">
            <BtnSecondary
              v-if="listingSourceType === 'MANUAL'"
              :prepend-icon="mdiPencil"
              @click="bookingCreateOrUpdateModalOpen = true"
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
                <v-btn color="red" variant="flat" @click="deleteBooking">Удалить</v-btn>
              </div>
            </div>
          </v-dialog>
        </div>
      </div>
    </div>
  </v-dialog>
</template>
