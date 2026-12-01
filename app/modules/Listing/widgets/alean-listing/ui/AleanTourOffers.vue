<script setup lang="ts">
  import type { AleanTourQuotedPackage } from '~/modules/Listing/entities/listing/lib/quoteAleanTour';
  import { formatDays } from '#shared/utils/wordForms';
  import AleanTourOfferDetails from './AleanTourOfferDetails.vue';
  import { formatMoney, tourPackageKey } from '../lib/formatAleanRoom';

  defineProps<{
    packages: AleanTourQuotedPackage[];
    tourRoomKey?: string;
    departCityName?: string | null;
  }>();

  const emit = defineEmits<{
    book: [tourPackage: AleanTourQuotedPackage];
  }>();

  const tourDetailItems = [
    {
      label: 'Подробнее о туре',
      icon: 'i-lucide-info',
      value: 'details',
      slot: 'details',
    },
  ];

  const tourAccordionUi = {
    root: 'mt-3 w-full',
    item: 'overflow-hidden rounded-xl border border-primary-300 bg-primary-50 last:border-b',
    trigger: 'justify-center rounded-none px-4 py-3 text-sm font-semibold text-primary-800',
    leadingIcon: 'size-5 text-primary-700',
    trailingIcon: 'size-5 text-primary-700',
    body: 'border-t border-primary-200 bg-white px-4 py-4 text-sm text-secondary-700',
  };
</script>

<template>
  <div class="flex flex-col gap-3 px-1 pb-4 pt-1">
    <p class="mb-0 mt-2 text-[15px] font-semibold text-primary-800">Варианты туров</p>
    <article
      v-for="(tourPackage, index) of packages"
      :key="tourPackageKey(tourPackage, index)"
      class="mt-4"
    >
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div class="min-w-0 flex-1">
          <div class="flex flex-wrap items-center gap-2">
            <p
              v-if="tourPackage.tourName"
              class="m-0 text-base font-semibold leading-snug text-secondary-900"
            >
              {{ tourPackage.tourName }}
            </p>
            <UBadge v-if="tourPackage.confirmRequired" color="primary" variant="soft" class="text-sm">
              По запросу
            </UBadge>
          </div>
          <p
            v-if="tourPackage.packetName && tourPackage.packetName !== tourPackage.tourName"
            class="mb-0 mt-1 text-sm text-secondary-500"
          >
            {{ tourPackage.packetName }}
          </p>
          <p v-if="tourPackage.mealServices?.length" class="mb-0 mt-2 text-sm text-secondary-900">
            <span class="text-secondary-500">Питание. </span>
            {{ tourPackage.mealServices.map((meal) => meal.name).join(', ') }}
          </p>
          <p v-if="tourPackage.flight" class="mb-0 mt-1 text-sm text-secondary-900">
            <span class="text-secondary-500">Перелёт. </span>
            <span v-if="departCityName">из {{ departCityName }}, </span>
            <span v-if="tourPackage.flight.placeClass">{{ tourPackage.flight.placeClass }}, </span>
            туда {{ tourPackage.flight.outbound.departureTime || '—' }}–{{
              tourPackage.flight.outbound.arrivalTime || '—'
            }}, обратно {{ tourPackage.flight.inbound.departureTime || '—' }}–{{
              tourPackage.flight.inbound.arrivalTime || '—'
            }}
          </p>
        </div>
        <div class="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:text-right">
          <div>
            <p class="m-0 whitespace-nowrap text-xl font-bold text-primary-700">
              {{ formatMoney(tourPackage.totalPrice) }}
            </p>
            <p class="mb-0 mt-0.5 text-xs text-secondary-500">
              за {{ formatDays(tourPackage.nights) }}
            </p>
          </div>
        </div>
      </div>
      <div class="mt-4 flex flex-wrap items-center gap-2">
        <UButton
          color="primary"
          variant="solid"
          aria-label="Забронировать тур"
          :disabled="!tourRoomKey"
          @click="emit('book', tourPackage)"
        >
          Забронировать
        </UButton>
      </div>
      <UAccordion type="multiple" :items="tourDetailItems" :ui="tourAccordionUi">
        <template #details-body>
          <AleanTourOfferDetails :tour-package="tourPackage" />
        </template>
      </UAccordion>
    </article>
  </div>
</template>
