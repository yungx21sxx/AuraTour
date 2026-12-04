<script setup lang="ts">
import type { AleanCalculatedPrice } from '#shared/types/response/alean.response'
import { formatDays } from '#shared/utils/wordForms'
import BtnPrimary from '~/common/ui/base/BtnPrimary.vue'
import {
  formatAccommodationString,
  formatMoney,
  roomsAvailableLabel,
  servicesWithoutMeals
} from '../lib/formatAleanRoom'

defineProps<{
  roomId: number
  prices: AleanCalculatedPrice[]
}>()

const emit = defineEmits<{
  book: [price: AleanCalculatedPrice]
}>()

function extraServices(price: AleanCalculatedPrice) {
  return servicesWithoutMeals(price.services, price.mealServices)
}
</script>

<template>
  <div class="flex flex-col gap-3 px-1 pb-4 pt-1">
    <p class="mb-0 text-[15px] font-semibold text-secondary-900">
      Варианты проживания
    </p>
    <article
      v-for="price of prices"
      :key="`${roomId}-${price.packetId}-${price.roomPlacingId}`"
      class="my-4"
    >
      <div class="flex flex-col gap-4 sm:flex-row sm:items-stretch sm:justify-between">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <p class="m-0 text-base font-semibold leading-snug text-secondary-900">
              {{ price.packetName || 'Проживание' }}
            </p>
            <UBadge v-if="price.confirmRequired" color="primary" variant="soft" class="text-sm">
              По запросу
            </UBadge>
          </div>
          <dl class="m-0 mt-3 grid gap-1 text-sm">
            <div v-if="price.placingName" class="flex gap-2">
              <dt class="w-28 shrink-0 text-secondary-500">
                Размещение
              </dt>
              <dd class="m-0 text-secondary-900">
                {{ formatAccommodationString(price.placingName) }}
              </dd>
            </div>
            <div class="flex gap-2">
              <dt class="w-28 shrink-0 text-secondary-500">
                Срок
              </dt>
              <dd class="m-0 text-secondary-900">
                {{ formatDays(price.nightsCount) }}
              </dd>
            </div>
            <div v-if="price.available != null" class="flex gap-2">
              <dt class="w-28 shrink-0 text-secondary-500">
                Номера
              </dt>
              <dd class="m-0 text-secondary-900">
                {{ roomsAvailableLabel(price.available) }}
              </dd>
            </div>
            <div v-if="price.mealServices?.length" class="flex gap-2">
              <dt class="w-28 shrink-0 text-secondary-500">
                Питание
              </dt>
              <dd class="m-0 text-secondary-900">
                {{ price.mealServices.map((meal) => meal.name).join(', ') }}
              </dd>
            </div>
          </dl>
          <div v-if="extraServices(price).length || price.hotelOptionSpecial" class="mt-3">
            <p class="m-0 text-sm font-semibold text-secondary-900">
              Дополнительно
            </p>
            <ul
              v-if="extraServices(price).length"
              class="m-0 mt-1 flex list-none flex-col gap-1 p-0 text-sm text-secondary-900"
            >
              <li v-for="service of extraServices(price)" :key="service.id">
                {{ service.name }}
                <span v-if="service.typeName" class="text-secondary-500">· {{ service.typeName }}</span>
              </li>
            </ul>
            <p v-if="price.hotelOptionSpecial" class="m-0 mt-1 text-sm leading-6 text-secondary-500">
              {{ price.hotelOptionSpecial }}
            </p>
          </div>
        </div>
        <div class="flex shrink-0 flex-col sm:items-end">
          <p class="m-0 whitespace-nowrap text-xl font-bold text-primary-700">
            {{ formatMoney(price.totalPrice) }}
          </p>
          <p class="mb-0 mt-0.5 text-xs text-secondary-500">
            за {{ formatDays(price.nightsCount) }}
          </p>
          <p v-if="price.dailyPrice" class="mb-0 mt-1 text-xs text-secondary-500">
            {{ formatMoney(price.dailyPrice) }} / сутки
          </p>
          <BtnPrimary
            class="mt-4 w-full sm:mt-auto sm:w-auto"
            aria-label="Оставить заявку на бронирование"
            @click="emit('book', price)"
          >
            Забронировать
          </BtnPrimary>
        </div>
      </div>
    </article>
  </div>
</template>
