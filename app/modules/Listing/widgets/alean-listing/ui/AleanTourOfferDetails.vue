<script setup lang="ts">
import type { AleanTourQuotedPackage } from '~/modules/Listing/entities/listing/lib/quoteAleanTour'
import { formatDays } from '#shared/utils/wordForms'
import {
  formatAccommodationString,
  formatMoney,
  formatTourDate,
  roomsAvailableLabel,
  servicesWithoutMeals
} from '../lib/formatAleanRoom'
import AleanFlightLeg from './AleanFlightLeg.vue'

const props = defineProps<{
  tourPackage: AleanTourQuotedPackage
}>()

const extraServices = computed(() =>
  servicesWithoutMeals(props.tourPackage.services, props.tourPackage.mealServices)
)
</script>

<template>
  <div class="flex flex-col gap-5">
    <section class="flex flex-col gap-2">
      <p class="m-0 text-sm font-semibold text-secondary-900">
        Проживание
      </p>
      <dl class="m-0 grid gap-1 text-sm">
        <div v-if="tourPackage.placing" class="flex gap-2">
          <dt class="w-28 shrink-0 text-secondary-500">
            Размещение
          </dt>
          <dd class="m-0 text-secondary-900">
            {{ formatAccommodationString(tourPackage.placing) }}
          </dd>
        </div>
        <div class="flex gap-2">
          <dt class="w-28 shrink-0 text-secondary-500">
            Даты
          </dt>
          <dd class="m-0 text-secondary-900">
            {{ formatTourDate(tourPackage.checkIn) }} — {{ formatTourDate(tourPackage.checkOut) }},
            {{ formatDays(tourPackage.nights) }}
          </dd>
        </div>
        <div class="flex gap-2">
          <dt class="w-28 shrink-0 text-secondary-500">
            Номера
          </dt>
          <dd class="m-0 text-secondary-900">
            {{ roomsAvailableLabel(tourPackage.available) }}
          </dd>
        </div>
      </dl>
    </section>

    <section v-if="tourPackage.flight" class="flex flex-col gap-2">
      <p class="m-0 text-sm font-semibold text-secondary-900">
        Перелёт
      </p>
      <div class="grid min-w-0 gap-3 sm:grid-cols-2">
        <AleanFlightLeg
          title="Туда"
          :leg="tourPackage.flight.outbound"
          :with-baggage="tourPackage.flight.withBaggage"
          :refundable="tourPackage.flight.refundable"
        />
        <AleanFlightLeg
          title="Обратно"
          :leg="tourPackage.flight.inbound"
          :with-baggage="tourPackage.flight.backWithBaggage"
          :refundable="tourPackage.flight.backRefundable"
        />
      </div>
    </section>

    <section
      v-if="tourPackage.transferName"
      class="flex flex-col gap-1 rounded-2xl border border-neutral-200 bg-white p-3.5"
    >
      <p class="m-0 text-sm font-semibold text-secondary-900">
        Трансфер
      </p>
      <p class="m-0 text-sm leading-6 text-secondary-500">
        {{ tourPackage.transferName }}, {{ formatMoney(tourPackage.transferPrice) }}, не входит в итог
        <span v-if="tourPackage.transferRequired">, обязательный</span>
      </p>
    </section>

    <section v-if="extraServices.length || tourPackage.hotelOptionSpecial" class="flex flex-col gap-2">
      <p class="m-0 text-sm font-semibold text-secondary-900">
        Дополнительно
      </p>
      <ul
        v-if="extraServices.length"
        class="m-0 flex list-none flex-col gap-1 p-0 text-sm text-secondary-900"
      >
        <li v-for="service of extraServices" :key="service.id">
          {{ service.name }}
          <span v-if="service.typeName" class="text-secondary-500">· {{ service.typeName }}</span>
        </li>
      </ul>
      <p v-if="tourPackage.hotelOptionSpecial" class="m-0 text-sm leading-6 text-secondary-500">
        {{ tourPackage.hotelOptionSpecial }}
      </p>
    </section>
  </div>
</template>
