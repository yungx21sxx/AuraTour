<script setup lang="ts">
import type { BookingItemWithListingAdminResponse } from '~/modules/Admin/Booking/types/response.types'
import { apiFetch } from '~/common/api/client'
import AppModal from '~/common/ui/base/AppModal.vue'
import {
  beautifyDates,
  getAleanPaymentStatusText,
  getStatusColor,
  getStatusText
} from '~/modules/Admin/Booking/utils'

const { booking } = defineProps<{
  booking: BookingItemWithListingAdminResponse
}>()

const emit = defineEmits<{
  (e: 'onUpdate'): void
}>()

const isOpen = defineModel<boolean>('isOpen', { required: true })

const deleteConfirmOpen = ref(false)
const { isMobile } = useDevice()
const currencyFormatter = new Intl.NumberFormat('ru-RU')
const bookingSourceType = computed(() => booking.sourceType ?? 'MANUAL')
const bookingAleanRoom = computed(() => booking.aleanRoom ?? null)
const bookingListingCid = computed(() => booking.listing.CID ?? null)
const photoFailed = ref(false)
const phoneCopied = ref(false)

watch(
  () => booking.listing?.photo,
  () => {
    photoFailed.value = false
  }
)

function formatMoney(value?: number | null) {
  return `${currencyFormatter.format(value || 0)} ₽`
}

function ruCount(count: number, one: string, few: string, many: string) {
  const n = Math.abs(count) % 100
  const last = n % 10
  if (n > 10 && n < 20)
    return `${count} ${many}`
  if (last > 1 && last < 5)
    return `${count} ${few}`
  if (last === 1)
    return `${count} ${one}`
  return `${count} ${many}`
}

const sourceLabel = computed(() =>
  bookingSourceType.value === 'MANUAL'
    ? 'Наш объект'
    : 'Алеан'
)
const guestName = computed(() =>
  booking.user
    ? [booking.user.name, booking.user.surname, booking.user.patronymic].filter(Boolean).join(' ')
    : [booking.userName, booking.userSurname, booking.userPatronymic].filter(Boolean).join(' ')
)
const guestInitials = computed(() =>
  guestName.value
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0).toLocaleUpperCase('ru-RU'))
    .join('')
)
const roomName = computed(
  () => booking.room?.name || bookingAleanRoom.value?.RoomCategoryName || 'Не указан'
)
const managerName = computed(() =>
  booking.managedBy
    ? [booking.managedBy.name, booking.managedBy.surname].filter(Boolean).join(' ')
    : 'Не назначен'
)
const guestsLabel = computed(() => {
  const parts = [
    ruCount(booking.adults, 'взрослый', 'взрослых', 'взрослых')
  ]
  if (booking.childrens > 0) {
    parts.push(ruCount(booking.childrens, 'ребёнок', 'ребёнка', 'детей'))
  }
  return parts.join(', ')
})
const nightsLabel = computed(() => ruCount(booking.nightsCount, 'ночь', 'ночи', 'ночей'))
const chargedTotal = computed(() =>
  booking.bonusApplied ? booking.totalPriceWithBonus : booking.totalPrice
)
const chargedPrepay = computed(() =>
  booking.bonusApplied ? booking.prepayWithBonus : booking.prepay
)
const phoneHref = computed(() => {
  const phone = booking.userPhone?.replace(/[^\d+]/g, '')
  return phone
    ? `tel:${phone}`
    : undefined
})
const listingHref = computed(() => {
  if (bookingSourceType.value === 'MANUAL')
    return `/listing/${booking.listing.id}`
  return bookingListingCid.value
    ? `/hotel/${bookingListingCid.value}`
    : null
})
const placeLabel = computed(() =>
  [booking.listing.city, booking.listing.address].filter(Boolean).join(', ')
)
const statusText = computed(() => {
  if (booking.isLandlordCreated)
    return 'Закрыто владельцем'
  if (booking.aleanPaymentInfo) {
    return getAleanPaymentStatusText(booking.aleanPaymentInfo.paymentStatus)
  }
  return getStatusText(booking.status)
})
type StatusUiColor
  = | 'primary'
    | 'secondary'
    | 'tertiary'
    | 'neutral'
    | 'error'
    | 'success'
    | 'warning'
    | 'info'

function uiStatusColor(color: string): StatusUiColor {
  if (color === 'green')
    return 'success'
  if (color === 'red')
    return 'error'
  if (color === 'blue')
    return 'info'
  if (color === 'orange' || color === 'amber')
    return 'warning'
  if (color === 'grey' || color === 'gray')
    return 'neutral'
  if (
    color === 'primary'
    || color === 'secondary'
    || color === 'tertiary'
    || color === 'neutral'
    || color === 'error'
    || color === 'success'
    || color === 'warning'
    || color === 'info'
  ) {
    return color
  }
  return 'neutral'
}

const rawStatusColor = computed(() => {
  if (booking.isLandlordCreated)
    return 'green'
  if (booking.aleanPaymentInfo)
    return 'secondary'
  return getStatusColor(booking.status)
})
const statusColor = computed(() => uiStatusColor(rawStatusColor.value))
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
      gray: 'bg-slate-300'
    })[rawStatusColor.value]
)

async function copyPhone() {
  if (!booking.userPhone)
    return
  try {
    await navigator.clipboard.writeText(booking.userPhone)
    phoneCopied.value = true
    window.setTimeout(() => {
      phoneCopied.value = false
    }, 2000)
  } catch {
    phoneCopied.value = false
  }
}

async function deleteBooking(bookingId: number) {
  deleteConfirmOpen.value = false
  await apiFetch(`/api/bookings/${bookingId}`, {
    method: 'DELETE'
  })
  isOpen.value = false
  emit('onUpdate')
}
</script>

<template>
  <AppModal
    v-model:open="isOpen"
    bare
    :title="`Бронирование №${booking.id}`"
    modal-class="max-w-[640px] p-0"
  >
    <div
      class="flex min-h-0 flex-col overflow-hidden bg-white text-slate-900"
      :class="isMobile ? 'h-full' : 'max-h-[90dvh] rounded-2xl'"
    >
      <header class="relative shrink-0 border-b border-slate-200 px-4 pb-3 pt-4 sm:px-5">
        <span class="absolute inset-x-0 top-0 h-1" :class="statusAccent" aria-hidden="true" />
        <div class="flex items-start gap-2">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <h2 class="m-0 text-base font-semibold">
                Бронь №{{ booking.id }}
              </h2>
              <span class="text-sm text-primary-700">{{ sourceLabel }}</span>
            </div>
            <div class="mt-2 flex flex-wrap items-center gap-2">
              <UBadge :color="statusColor" variant="soft" size="sm">
                {{ statusText }}
              </UBadge>
              <span class="text-xs text-slate-500">
                Создано {{ beautifyDates(booking.createdAt) }}
              </span>
            </div>
          </div>
          <UButton
            type="button"
            color="neutral"
            variant="ghost"
            square
            size="sm"
            aria-label="Закрыть"
            @click="isOpen = false"
          >
            <UIcon name="i-lucide-x" class="size-[18px]" />
          </UButton>
        </div>
      </header>

      <div class="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5">
        <div class="flex items-start gap-3">
          <img
            v-if="booking.listing.photo && !photoFailed"
            :src="booking.listing.photo"
            alt=""
            width="56"
            height="56"
            class="h-14 w-14 shrink-0 rounded-xl object-cover"
            @error="photoFailed = true"
          >
          <span
            v-else
            class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400"
            aria-hidden="true"
          >
            <UIcon name="i-lucide-building" class="size-6" />
          </span>
          <div class="min-w-0">
            <p class="m-0 line-clamp-2 text-base font-semibold leading-5">
              {{ booking.listing.title }}
            </p>
            <p class="m-0 mt-1 line-clamp-2 text-sm leading-5 text-slate-500">
              {{ placeLabel }}
            </p>
          </div>
        </div>

        <div
          class="mt-4 flex flex-col gap-4 border-t border-slate-200 pt-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <p class="m-0 text-2xl font-semibold leading-none tracking-tight">
              {{ beautifyDates(booking.checkIn) }} – {{ beautifyDates(booking.checkOut) }}
            </p>
            <p class="m-0 mt-2 text-sm text-slate-600">
              {{ nightsLabel }}, {{ guestsLabel }}
            </p>
          </div>

          <dl class="m-0 grid gap-1.5 text-sm sm:shrink-0">
            <div class="flex items-baseline justify-between gap-6">
              <dt class="text-slate-500">
                Итого
              </dt>
              <dd class="m-0 text-right font-semibold tabular-nums">
                <span
                  v-if="booking.bonusApplied"
                  class="mr-2 font-normal text-slate-400 line-through"
                >
                  {{ formatMoney(booking.totalPrice) }}
                </span>
                {{ formatMoney(chargedTotal) }}
              </dd>
            </div>
            <div class="flex items-baseline justify-between gap-6">
              <dt class="text-slate-500">
                Предоплата
              </dt>
              <dd class="m-0 text-right font-semibold tabular-nums">
                <span
                  v-if="booking.bonusApplied"
                  class="mr-2 font-normal text-slate-400 line-through"
                >
                  {{ formatMoney(booking.prepay) }}
                </span>
                {{ formatMoney(chargedPrepay) }}
              </dd>
            </div>
            <div v-if="booking.bonusApplied" class="flex items-baseline justify-between gap-6">
              <dt class="text-slate-500">
                Списано бонусов
              </dt>
              <dd class="m-0 text-right font-semibold tabular-nums">
                {{ booking.bonusAppliedCount }}
              </dd>
            </div>
          </dl>
        </div>

        <section class="mt-4 border-t border-slate-200 pt-4" aria-label="Гость">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-start">
            <div class="flex min-w-0 flex-1 items-start gap-3">
              <span
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-primary-700 text-sm font-semibold text-white"
                aria-hidden="true"
              >
                <template v-if="guestInitials">{{ guestInitials }}</template>
                <UIcon v-else name="i-lucide-user" class="size-[22px]" />
              </span>
              <div class="min-w-0">
                <p class="m-0 text-base font-semibold leading-5 text-slate-900">
                  {{ guestName || 'Гость не указан' }}
                </p>
                <div class="mt-1 flex flex-wrap items-center gap-1">
                  <a
                    v-if="phoneHref"
                    :href="phoneHref"
                    class="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 underline decoration-primary-700 underline-offset-2 hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
                    :aria-label="`Позвонить ${booking.userPhone}`"
                  >
                    <UIcon name="i-lucide-phone" class="size-[18px]" />
                    {{ booking.userPhone }}
                  </a>
                  <span v-else class="text-sm text-slate-500">Телефон не указан</span>
                  <UButton
                    v-if="booking.userPhone"
                    type="button"
                    size="sm"
                    variant="ghost"
                    color="primary"
                    @click="copyPhone"
                  >
                    <template #leading>
                      <UIcon name="i-lucide-copy" class="size-[18px]" />
                    </template>
                    {{ phoneCopied ? 'Скопировано' : 'Скопировать' }}
                  </UButton>
                </div>
                <p
                  v-if="booking.userEmail"
                  class="m-0 mt-1 break-all text-sm leading-5 text-slate-600"
                >
                  {{ booking.userEmail }}
                </p>
                <p v-if="booking.user" class="m-0 mt-1 text-sm leading-5 text-slate-500">
                  {{ booking.user.bonusPoints }} баллов на счёте
                </p>
                <p v-else class="m-0 mt-1 text-sm leading-5 text-slate-500">
                  Аккаунт не привязан
                </p>
              </div>
            </div>
            <UButton
              v-if="booking.user"
              class="w-full sm:w-auto"
              color="primary"
              variant="solid"
              :to="`/admin/user/${booking.user.id}`"
              :aria-label="`Открыть профиль ${guestName || 'гостя'}`"
            >
              Открыть профиль
            </UButton>
          </div>
        </section>

        <dl class="m-0 mt-4 border-t border-slate-200">
          <div class="flex items-baseline justify-between gap-4 border-b border-slate-100 py-2.5">
            <dt class="shrink-0 text-sm text-slate-500">
              Номер
            </dt>
            <dd class="m-0 max-w-[65%] text-right text-sm font-medium">
              {{ roomName }}
            </dd>
          </div>
          <div
            v-if="booking.aleanBookingPacket?.packetName"
            class="flex items-baseline justify-between gap-4 border-b border-slate-100 py-2.5"
          >
            <dt class="shrink-0 text-sm text-slate-500">
              Пакет
            </dt>
            <dd class="m-0 max-w-[65%] text-right text-sm font-medium">
              {{ booking.aleanBookingPacket.packetName }}
            </dd>
          </div>
          <div
            v-if="booking.aleanBookingPacket?.placingName"
            class="flex items-baseline justify-between gap-4 border-b border-slate-100 py-2.5"
          >
            <dt class="shrink-0 text-sm text-slate-500">
              Размещение
            </dt>
            <dd class="m-0 max-w-[65%] text-right text-sm font-medium">
              {{ booking.aleanBookingPacket.placingName }}
            </dd>
          </div>
          <div class="flex items-baseline justify-between gap-4 border-b border-slate-100 py-2.5">
            <dt class="shrink-0 text-sm text-slate-500">
              Менеджер
            </dt>
            <dd class="m-0 max-w-[65%] text-right text-sm font-medium">
              {{ managerName }}
            </dd>
          </div>
          <div
            v-if="booking.transfer && !booking.transferComment"
            class="flex items-baseline justify-between gap-4 border-b border-slate-100 py-2.5"
          >
            <dt class="shrink-0 text-sm text-slate-500">
              Трансфер
            </dt>
            <dd class="m-0 text-right text-sm font-medium">
              Нужен
            </dd>
          </div>
        </dl>

        <div
          v-if="booking.comment || (booking.transfer && booking.transferComment)"
          class="mt-4 space-y-3 text-sm leading-5"
        >
          <p v-if="booking.transfer && booking.transferComment" class="m-0 whitespace-pre-wrap">
            <span class="text-slate-500">Трансфер. </span>{{ booking.transferComment }}
          </p>
          <p v-if="booking.comment" class="m-0 whitespace-pre-wrap">
            <span class="text-slate-500">Комментарий. </span>{{ booking.comment }}
          </p>
        </div>
      </div>

      <footer
        class="flex shrink-0 items-center gap-2 border-t border-slate-200 px-3 pt-2.5 sm:px-5"
        :class="isMobile ? 'pb-[max(0.625rem,env(safe-area-inset-bottom))]' : 'pb-2.5'"
      >
        <UButton
          type="button"
          variant="ghost"
          color="error"
          size="sm"
          class="!px-2"
          @click="deleteConfirmOpen = true"
        >
          Удалить
        </UButton>
        <UButton
          v-if="listingHref"
          variant="outline"
          color="neutral"
          size="sm"
          class="!px-3"
          :href="listingHref"
          aria-label="Страница объекта"
        >
          <span class="sm:hidden">Объект</span>
          <span class="hidden sm:inline">Страница объекта</span>
        </UButton>
        <UButton
          color="primary"
          variant="solid"
          size="sm"
          class="ml-auto !px-3"
          :to="`/admin/bookings/${booking.id}`"
        >
          Редактировать
        </UButton>
      </footer>
    </div>
  </AppModal>

  <AppModal
    v-model:open="deleteConfirmOpen"
    bare
    :title="`Удалить бронь №${booking.id}?`"
    modal-class="max-w-[420px]"
  >
    <div class="rounded-2xl bg-white p-6">
      <h3 class="m-0 text-lg font-semibold text-slate-900">
        Удалить бронь №{{ booking.id }}?
      </h3>
      <p class="mb-6 mt-2 text-sm text-slate-500">
        Это действие нельзя отменить.
      </p>
      <div class="flex flex-wrap justify-end gap-3">
        <UButton type="button" variant="ghost" color="neutral" @click="deleteConfirmOpen = false">
          Отмена
        </UButton>
        <UButton type="button" color="error" variant="solid" @click="deleteBooking(booking.id)">
          Удалить
        </UButton>
      </div>
    </div>
  </AppModal>
</template>
