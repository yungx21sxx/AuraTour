<script setup lang="ts">
  import type { AleanTourFlightLeg } from '#shared/types/dto/alean-tour-availability.dto';
  import { baggageLabel, flightLegTitle, refundLabel } from '../lib/formatAleanRoom';

  defineProps<{
    title: string;
    leg: AleanTourFlightLeg;
    withBaggage: boolean;
    refundable: boolean;
  }>();
</script>

<template>
  <div class="min-w-0 overflow-hidden rounded-2xl border border-neutral-200 bg-white p-3.5 max-[360px]:p-2.5">
    <div class="mb-3 flex min-w-0 items-center justify-between gap-2">
      <span class="shrink-0 text-xs font-semibold uppercase tracking-wide text-primary-700">
        {{ title }}
      </span>
      <span class="min-w-0 truncate text-xs text-secondary-500">
        {{ flightLegTitle(leg) }}
      </span>
    </div>
    <div class="flex min-w-0 items-center gap-1.5 max-[360px]:gap-1">
      <div class="min-w-0 shrink">
        <p class="m-0 text-xl font-bold tabular-nums text-secondary-900 max-[360px]:text-base">
          {{ leg.departureTime || '—' }}
        </p>
        <p class="mb-0 mt-0.5 truncate text-xs text-secondary-500">
          {{ leg.departureAirport }}
        </p>
      </div>
      <div class="flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 max-[360px]:max-w-6">
        <div class="flex w-full min-w-0 items-center gap-1 text-primary-700">
          <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-current max-[360px]:hidden" />
          <span class="h-px min-w-0 flex-1 bg-neutral-300 max-[360px]:hidden" />
          <UIcon name="i-lucide-plane" class="size-3.5 shrink-0" />
          <span class="h-px min-w-0 flex-1 bg-neutral-300 max-[360px]:hidden" />
          <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-current max-[360px]:hidden" />
        </div>
        <span
          v-if="leg.duration"
          class="truncate text-[11px] text-secondary-500 max-[360px]:hidden"
        >
          {{ leg.duration }}
        </span>
      </div>
      <div class="min-w-0 shrink text-right">
        <p class="m-0 text-xl font-bold tabular-nums text-secondary-900 max-[360px]:text-base">
          {{ leg.arrivalTime || '—' }}
        </p>
        <p class="mb-0 mt-0.5 truncate text-xs text-secondary-500">
          {{ leg.arrivalAirport }}
        </p>
      </div>
    </div>
    <div class="mt-3 flex flex-wrap gap-1.5">
      <UBadge color="neutral" variant="soft" class="text-sm">
        {{ baggageLabel(withBaggage) }}
      </UBadge>
      <UBadge color="neutral" variant="soft" class="text-sm">
        {{ refundLabel(refundable) }}
      </UBadge>
    </div>
  </div>
</template>
