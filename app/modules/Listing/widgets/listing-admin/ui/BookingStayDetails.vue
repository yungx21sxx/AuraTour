<script setup lang="ts">
import type { CloseDatesResponse } from '#shared/types/dto/booking.dto'
import type { ListingBookingItemAdminResponse } from '~/common/types/booking-admin'
import { getAleanPaymentStatusText } from '~/modules/Admin/Booking/utils'

export type StayBooking = ListingBookingItemAdminResponse & {
  sourceType?: 'MANUAL' | 'ALEAN' | null
  aleanRoom?: { RoomCategoryName?: string | null } | null
  childrenAges?: number[] | null
  isAdminCreated?: boolean
}

const props = withDefaults(
  defineProps<{
    booking?: StayBooking | null
    closedDate?: CloseDatesResponse | null
    sourceType?: 'MANUAL' | 'ALEAN' | null
    showUserProfile?: boolean
    mobile?: boolean
  }>(),
  {
    booking: null,
    closedDate: null,
    sourceType: null,
    showUserProfile: true,
    mobile: false
  }
)

const emit = defineEmits<{
  close: []
}>()

const currencyFormatter = new Intl.NumberFormat('ru-RU')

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

function formatMoney(value?: number | null) {
  return `${currencyFormatter.format(value || 0)} ₽`
}

function formatStayDate(value: Date | string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime()))
    return ''
  const withYear = date.getFullYear() !== new Date().getFullYear()
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: withYear ? 'numeric' : undefined
  }).format(date)
}

function formatWeekday(value: Date | string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime()))
    return ''
  return new Intl.DateTimeFormat('ru-RU', { weekday: 'long' }).format(date)
}

function formatFullDate(value: Date | string | null | undefined) {
  if (!value)
    return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime()))
    return ''
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(date)
}

function getStatusText(status: string) {
  switch (status) {
    case 'PENDING':
      return 'В ожидании'
    case 'CONFIRMED':
      return 'Подтверждено'
    case 'CANCELLED':
      return 'Отменено'
    case 'COMPLETED':
      return 'Завершено'
    default:
      return 'Неизвестно'
  }
}

function getStatusIcon(status: string) {
  switch (status) {
    case 'PENDING':
      return 'i-lucide-clock'
    case 'CONFIRMED':
      return 'i-lucide-circle-check'
    case 'CANCELLED':
      return 'i-lucide-ban'
    case 'COMPLETED':
      return 'i-lucide-circle-check'
    default:
      return 'i-lucide-circle-question-mark'
  }
}

function getStatusColor(status: string) {
  switch (status) {
    case 'PENDING':
      return 'neutral'
    case 'CONFIRMED':
      return 'success'
    case 'CANCELLED':
      return 'error'
    case 'COMPLETED':
      return 'info'
    default:
      return 'neutral'
  }
}

const guestName = computed(() =>
  [props.booking?.userName, props.booking?.userSurname].filter(Boolean).join(' ')
)
const roomName = computed(
  () =>
    props.booking?.room?.name
    || props.booking?.aleanRoom?.RoomCategoryName
    || props.booking?.aleanBookingPacket?.placingName
    || ''
)
const guestsLabel = computed(() => {
  if (!props.booking)
    return ''
  const parts = [
    ruCount(props.booking.adults, 'взрослый', 'взрослых', 'взрослых')
  ]
  if (props.booking.childrens > 0) {
    parts.push(ruCount(props.booking.childrens, 'ребёнок', 'ребёнка', 'детей'))
  }
  return parts.join(', ')
})
const childrenAgesLabel = computed(() => {
  const ages = props.booking?.childrenAges
  if (!Array.isArray(ages) || ages.length === 0)
    return ''
  return ages.filter(age => typeof age === 'number').join(', ')
})
const nightsLabel = computed(() =>
  props.booking
    ? ruCount(props.booking.nightsCount, 'ночь', 'ночи', 'ночей')
    : ''
)
const closedNightsLabel = computed(() => {
  if (!props.closedDate)
    return ''
  const start = new Date(props.closedDate.checkIn)
  const end = new Date(props.closedDate.checkOut)
  const nights = Math.max(0, Math.round((end.getTime() - start.getTime()) / 86_400_000))
  return ruCount(nights, 'ночь', 'ночи', 'ночей')
})
const chargedTotal = computed(() => {
  if (!props.booking)
    return 0
  return props.booking.bonusApplied
    ? props.booking.totalPriceWithBonus
    : props.booking.totalPrice
})
const chargedPrepay = computed(() => {
  if (!props.booking)
    return 0
  return props.booking.bonusApplied ? props.booking.prepayWithBonus : props.booking.prepay
})
const dueOnArrival = computed(() => Math.max(0, chargedTotal.value - chargedPrepay.value))
const phoneHref = computed(() => {
  const phone = props.booking?.userPhone?.replace(/[^\d+]/g, '')
  return phone
    ? `tel:${phone}`
    : undefined
})
const resolvedSource = computed(() => props.sourceType ?? props.booking?.sourceType ?? null)
const accentColor = computed(() => {
  if (!props.booking)
    return '#777680'
  if (props.booking.isLandlordCreated)
    return '#3d8c3d'
  const colors: Record<string, string> = {
    green: '#3d8c3d',
    red: '#CF2C27',
    blue: '#415F91',
    grey: '#757575'
  }
  return colors[getStatusColor(props.booking.status)] ?? '#535A92'
})
</script>

<template>
  <div
    class="details-sheet"
    :class="{ 'details-sheet_mobile': mobile }"
    :style="{ '--accent': accentColor }"
  >
    <header class="details-head">
      <span class="details-accent" aria-hidden="true" />
      <div class="details-head__row">
        <div class="min-w-0">
          <p class="details-meta">
            <template v-if="booking">
              Бронь №{{ booking.id }}
            </template>
            <template v-else>
              Закрытый период
            </template>
          </p>
          <h2 class="details-title">
            <template v-if="booking">
              {{ guestName || 'Гость не указан' }}
            </template>
            <template v-else-if="closedDate?.roomName">
              {{ closedDate.roomName }}
            </template>
            <template v-else>
              Даты закрыты
            </template>
          </h2>
          <div class="details-status">
            <UBadge
              v-if="booking?.isLandlordCreated"
              size="sm"
              variant="soft"
              :color="getStatusColor('CONFIRMED')"
            >
              <span class="inline-flex items-center gap-1">
                <UIcon :name="getStatusIcon('CONFIRMED')" class="size-3.5" />
                Закрыто владельцем
              </span>
            </UBadge>
            <UBadge
              v-else-if="booking"
              size="sm"
              variant="soft"
              :color="getStatusColor(booking.status)"
            >
              <span class="inline-flex items-center gap-1">
                <UIcon :name="getStatusIcon(booking.status)" class="size-3.5" />
                {{ getStatusText(booking.status) }}
              </span>
            </UBadge>
            <UBadge v-else-if="closedDate?.closedBy === 'ADMIN'" size="sm" variant="soft" color="primary">
              Закрыто админом
            </UBadge>
            <UBadge v-else size="sm" variant="soft" color="primary">
              Закрыто отельером
            </UBadge>
            <span v-if="booking" class="details-meta">Создана {{ formatFullDate(booking.createdAt) }}</span>
          </div>
        </div>
        <UButton color="neutral" variant="ghost" square size="sm" aria-label="Закрыть" @click="emit('close')">
          <UIcon name="i-lucide-x" class="size-5" />
        </UButton>
      </div>
    </header>

    <div class="details-body">
      <template v-if="booking">
        <div class="stay">
          <div>
            <div class="stay__label">
              Заезд
            </div>
            <div class="stay__date">
              {{ formatStayDate(booking.checkIn) }}
            </div>
            <div class="stay__weekday">
              {{ formatWeekday(booking.checkIn) }}
            </div>
          </div>
          <div class="stay__span">
            {{ nightsLabel }}
          </div>
          <div class="stay__out">
            <div class="stay__label">
              Выезд
            </div>
            <div class="stay__date">
              {{ formatStayDate(booking.checkOut) }}
            </div>
            <div class="stay__weekday">
              {{ formatWeekday(booking.checkOut) }}
            </div>
          </div>
        </div>

        <dl class="money">
          <div class="money__row">
            <dt>Итого</dt>
            <dd>
              <span v-if="booking.bonusApplied" class="money__old">{{
                formatMoney(booking.totalPrice)
              }}</span>
              {{ formatMoney(chargedTotal) }}
            </dd>
          </div>
          <div class="money__row">
            <dt>Предоплата</dt>
            <dd>
              <span v-if="booking.bonusApplied" class="money__old">{{
                formatMoney(booking.prepay)
              }}</span>
              {{ formatMoney(chargedPrepay) }}
            </dd>
          </div>
          <div class="money__row">
            <dt>{{ dueOnArrival > 0 ? 'К оплате на месте' : 'Остаток' }}</dt>
            <dd>{{ formatMoney(dueOnArrival) }}</dd>
          </div>
          <div v-if="booking.bonusApplied" class="money__row">
            <dt>Списано бонусов</dt>
            <dd>{{ booking.bonusAppliedCount }}</dd>
          </div>
        </dl>

        <dl class="facts">
          <div class="facts__row">
            <dt>Гости</dt>
            <dd>
              {{ guestsLabel
              }}<template v-if="childrenAgesLabel">
                , возраст {{ childrenAgesLabel }}
              </template>
            </dd>
          </div>
          <div class="facts__row">
            <dt>Номер</dt>
            <dd>{{ roomName || 'Не указан' }}</dd>
          </div>
          <div class="facts__row">
            <dt>Телефон</dt>
            <dd>
              <a v-if="phoneHref" :href="phoneHref" class="details-link">{{ booking.userPhone }}</a>
              <template v-else>
                Не указан
              </template>
            </dd>
          </div>
          <div v-if="booking.userEmail" class="facts__row">
            <dt>Почта</dt>
            <dd>
              <a :href="`mailto:${booking.userEmail}`" class="details-link">{{
                booking.userEmail
              }}</a>
            </dd>
          </div>
          <div class="facts__row">
            <dt>Трансфер</dt>
            <dd>{{ booking.transfer ? 'Нужен' : 'Не нужен' }}</dd>
          </div>
          <div v-if="resolvedSource" class="facts__row">
            <dt>Источник</dt>
            <dd>{{ resolvedSource === 'ALEAN' ? 'Алеан' : 'Наш объект' }}</dd>
          </div>
          <div v-if="booking.isAdminCreated" class="facts__row">
            <dt>Кто создал</dt>
            <dd>Администратор</dd>
          </div>
        </dl>

        <div v-if="booking.comment || (booking.transfer && booking.transferComment)" class="notes">
          <p v-if="booking.transfer && booking.transferComment">
            <span>Трансфер. </span>{{ booking.transferComment }}
          </p>
          <p v-if="booking.comment">
            <span>Комментарий. </span>{{ booking.comment }}
          </p>
        </div>

        <section v-if="booking.aleanBookingPacket || booking.aleanPaymentInfo" class="packet">
          <h3>Пакет и оплата Алеан</h3>
          <dl class="facts">
            <div v-if="booking.aleanBookingPacket?.packetName" class="facts__row">
              <dt>Пакет</dt>
              <dd>{{ booking.aleanBookingPacket.packetName }}</dd>
            </div>
            <div v-if="booking.aleanBookingPacket?.placingName" class="facts__row">
              <dt>Размещение</dt>
              <dd>{{ booking.aleanBookingPacket.placingName }}</dd>
            </div>
            <div v-if="booking.aleanBookingPacket?.dailyPrice" class="facts__row">
              <dt>Цена за ночь</dt>
              <dd>{{ formatMoney(booking.aleanBookingPacket.dailyPrice) }}</dd>
            </div>
            <div v-if="booking.aleanPaymentInfo" class="facts__row">
              <dt>Статус оплаты</dt>
              <dd>{{ getAleanPaymentStatusText(booking.aleanPaymentInfo.paymentStatus) }}</dd>
            </div>
            <div v-if="booking.aleanPaymentInfo?.prepayDate" class="facts__row">
              <dt>Дата предоплаты</dt>
              <dd>{{ formatFullDate(booking.aleanPaymentInfo.prepayDate) }}</dd>
            </div>
            <div v-if="booking.aleanPaymentInfo?.mainPaymentDate" class="facts__row">
              <dt>Основной платёж</dt>
              <dd>{{ formatFullDate(booking.aleanPaymentInfo.mainPaymentDate) }}</dd>
            </div>
            <div v-if="booking.aleanPaymentInfo" class="facts__row">
              <dt>Сумма основного платежа</dt>
              <dd>{{ formatMoney(booking.aleanPaymentInfo.mainPaymentAmount) }}</dd>
            </div>
          </dl>
        </section>

        <section v-if="booking.user" class="account">
          <h3>Аккаунт гостя</h3>
          <dl class="facts">
            <div class="facts__row">
              <dt>Имя в аккаунте</dt>
              <dd>{{ booking.user.name }} {{ booking.user.surname }}</dd>
            </div>
            <div class="facts__row">
              <dt>Телефон</dt>
              <dd>{{ booking.user.phone || 'Не указан' }}</dd>
            </div>
            <div class="facts__row">
              <dt>Почта</dt>
              <dd>{{ booking.user.email || 'Не указана' }}</dd>
            </div>
            <div class="facts__row">
              <dt>Бонусные баллы</dt>
              <dd>{{ booking.user.bonusPoints }}</dd>
            </div>
          </dl>
          <NuxtLink
            v-if="showUserProfile"
            :to="`/admin/user/${booking.user.id}`"
            class="details-link"
          >
            Открыть профиль
          </NuxtLink>
        </section>
      </template>

      <template v-else-if="closedDate">
        <div class="stay">
          <div>
            <div class="stay__label">
              С
            </div>
            <div class="stay__date">
              {{ formatStayDate(closedDate.checkIn) }}
            </div>
            <div class="stay__weekday">
              {{ formatWeekday(closedDate.checkIn) }}
            </div>
          </div>
          <div class="stay__span">
            {{ closedNightsLabel }}
          </div>
          <div class="stay__out">
            <div class="stay__label">
              По
            </div>
            <div class="stay__date">
              {{ formatStayDate(closedDate.checkOut) }}
            </div>
            <div class="stay__weekday">
              {{ formatWeekday(closedDate.checkOut) }}
            </div>
          </div>
        </div>
        <dl class="facts">
          <div v-if="closedDate.roomName" class="facts__row">
            <dt>Номер</dt>
            <dd>{{ closedDate.roomName }}</dd>
          </div>
          <div class="facts__row">
            <dt>Комментарий</dt>
            <dd>{{ closedDate.comment || 'Без комментария' }}</dd>
          </div>
        </dl>
      </template>
    </div>

    <footer v-if="$slots.footer" class="details-foot" :class="{ 'details-foot_mobile': mobile }">
      <slot name="footer" />
    </footer>
  </div>
</template>

<style scoped lang="scss">
  .details-sheet {
    display: flex;
    min-height: 0;
    max-height: 90dvh;
    flex-direction: column;
    background: #fff;
    color: #1b1b21;
    border-radius: 20px;
    overflow: hidden;
  }

  .details-sheet_mobile {
    height: 100%;
    max-height: none;
    border-radius: 0;
  }

  .details-accent {
    position: absolute;
    inset: 0 0 auto;
    height: 4px;
    background: var(--accent);
  }

  .details-head {
    position: relative;
    flex-shrink: 0;
    padding: 18px 16px 14px;
    border-bottom: 1px solid #e3e1ec;
  }

  .details-head__row {
    display: flex;
    align-items: flex-start;
    gap: 8px;
  }

  .details-meta {
    margin: 0;
    color: #5b5d72;
    font-size: 0.8125rem;
  }

  .details-title {
    margin: 2px 0 0;
    font-size: 1.5rem;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1.2;
  }

  .details-status {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin-top: 10px;
  }

  .details-body {
    min-height: 0;
    flex: 1;
    overflow-y: auto;
    padding: 16px;
  }

  .stay {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    gap: 12px;
    align-items: center;
    padding: 16px;
    background: #dfe0ff;
    border-radius: 16px;
  }

  .stay__label {
    color: #3b4279;
    font-size: 0.8125rem;
  }

  .stay__date {
    margin-top: 2px;
    font-size: 1.25rem;
    font-weight: 600;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
    line-height: 1.2;
  }

  .stay__weekday {
    margin-top: 2px;
    color: #3b4279;
    font-size: 0.8125rem;
  }

  .stay__span {
    color: #3b4279;
    font-size: 0.875rem;
    font-weight: 600;
    text-align: center;
  }

  .stay__out {
    text-align: right;
  }

  .money {
    margin: 16px 0 0;
  }

  .money__row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 16px;
    padding: 4px 0;
    font-variant-numeric: tabular-nums;
  }

  .money__row dt {
    color: #5b5d72;
    font-size: 0.875rem;
  }

  .money__row dd {
    margin: 0;
    font-weight: 600;
    text-align: right;
  }

  .money__old {
    margin-right: 8px;
    color: #777680;
    font-weight: 400;
    text-decoration: line-through;
  }

  .facts {
    margin: 8px 0 0;
    border-top: 1px solid #e3e1ec;
  }

  .facts__row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 16px;
    padding: 10px 0;
    border-bottom: 1px solid #efedf4;
    font-size: 0.875rem;
  }

  .facts__row dt {
    flex-shrink: 0;
    color: #5b5d72;
  }

  .facts__row dd {
    margin: 0;
    max-width: 68%;
    font-weight: 500;
    text-align: right;
  }

  .notes {
    margin-top: 16px;
    font-size: 0.875rem;
    line-height: 1.45;
  }

  .notes p {
    margin: 0 0 8px;
    white-space: pre-wrap;
  }

  .notes span {
    color: #5b5d72;
  }

  .packet,
  .account {
    margin-top: 20px;
  }

  .packet h3,
  .account h3 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
  }

  .details-link {
    color: #535a92;
    text-underline-offset: 2px;
  }

  .details-link:hover {
    text-decoration: underline;
  }

  .details-link:focus-visible {
    outline: 2px solid #535a92;
    outline-offset: 2px;
  }

  .account .details-link {
    display: inline-block;
    margin-top: 12px;
    font-size: 0.875rem;
    font-weight: 500;
  }

  .details-foot {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 8px;
    padding: 10px 12px 12px;
    border-top: 1px solid #e3e1ec;
  }

  .details-foot_mobile {
    padding-bottom: max(12px, env(safe-area-inset-bottom));
  }

  @media (max-width: 520px) {
    .stay__date {
      font-size: 1.05rem;
    }
  }
</style>
