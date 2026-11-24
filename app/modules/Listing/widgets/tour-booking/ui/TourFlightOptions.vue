<script setup lang="ts">
  import {
    mdiBagSuitcase,
    mdiBagSuitcaseOff,
    mdiCloseCircleOutline,
    mdiInformationOutline,
    mdiRefresh,
  } from '@mdi/js';
  import { formatDays } from '#shared/utils/wordForms';
  import type { TourFlightRow } from '~/modules/Listing/features/tour-booking';
  import TourFlightRoute from './TourFlightRoute.vue';

  const props = defineProps<{
    itinerary: TourFlightRow | null;
    fares: TourFlightRow[];
    selectedKey: string | null;
    transferChoice: string | null | undefined;
  }>();

  const emit = defineEmits<{
    select: [key: string];
    transfer: [id: string | null];
    back: [];
    continue: [];
  }>();

  const selected = computed(
    () => props.fares.find((fare) => fare.key === props.selectedKey) ?? null,
  );

  const total = computed(() => {
    const fare = selected.value;

    if (!fare) {
      return 0;
    }

    const transfer =
      fare.tourPackage.transfers?.find((item) => item.id === props.transferChoice)?.price ?? 0;

    return fare.tourPackage.totalPrice + transfer;
  });

  const selectedLegs = computed(() => {
    const flight = props.itinerary?.tourPackage.flight;

    return flight ? [flight.outbound, flight.inbound] : [];
  });

  const transfers = computed(() => selected.value?.tourPackage.transfers ?? []);
  const transferRequired = computed(() => transfers.value.some((transfer) => transfer.required));
  const canContinue = computed(() => {
    if (!selected.value) {
      return false;
    }

    if (!transfers.value.length) {
      return true;
    }

    if (props.transferChoice === undefined) {
      return false;
    }

    if (transferRequired.value && props.transferChoice == null) {
      return false;
    }

    return true;
  });

  const fareBase = computed(() => {
    let cheapest = Number.POSITIVE_INFINITY;

    for (const fare of props.fares) {
      if (fare.tourPackage.priceKnown === false) {
        continue;
      }

      cheapest = Math.min(cheapest, fare.tourPackage.totalPrice);
    }

    return Number.isFinite(cheapest) ? cheapest : 0;
  });

  function formatMoney(value: number) {
    return `${value.toLocaleString('ru-RU')} ₽`;
  }

  function formatRubles(value: number) {
    return `${value.toLocaleString('ru-RU')} р.`;
  }

  function baggageText(included: boolean, refundable: boolean) {
    if (!included) {
      return 'Без багажа';
    }

    // Как у Алеана: 10 кг обычный, 20 кг у возвратного. Веса в SOAP нет.
    return refundable ? 'Багаж: 20 кг' : 'Багаж: 10 кг';
  }

  function fareDelta(fare: TourFlightRow) {
    if (fare.tourPackage.priceKnown === false) {
      return null;
    }

    return fare.tourPackage.totalPrice - fareBase.value;
  }
</script>

<template>
  <div v-if="!itinerary" class="mt-5 flex flex-col gap-4">
    <p
      class="m-0 rounded-[20px] border border-md3-outlineVariant/40 bg-md3-surface p-4 leading-[1.45] text-md3-onSurfaceVariant"
    >
      Сначала выберите рейс
    </p>
    <button
      type="button"
      class="cursor-pointer self-start border-0 bg-transparent p-0 font-semibold text-md3-primary"
      @click="emit('back')"
    >
      К списку рейсов
    </button>
  </div>
  <div v-else class="mt-5 flex flex-col gap-4">
    <TourFlightRoute v-if="selectedLegs.length" :legs="selectedLegs" />

    <section class="flex flex-col gap-3">
      <p
        class="m-0 flex items-start gap-2.5 rounded-2xl border border-md3-outlineVariant/40 px-4 py-3.5 text-sm leading-[1.45] text-md3-onSurfaceVariant"
      >
        <v-icon class="mt-px shrink-0 text-md3-primary" :icon="mdiInformationOutline" size="18" />
        <span>
          Максимальный вес сумки, как правило, составляет 23 кг, но может меняться в зависимости от
          авиакомпании и класса билета. Пожалуйста, уточняйте перед вылетом вес багажа в выбранной
          авиакомпании.
        </span>
      </p>
      <h2 class="m-0 mt-1 text-[22px] font-bold text-md3-onSurface">Выберите тариф</h2>
      <article
        v-for="fare of fares"
        :key="fare.key"
        class="grid grid-cols-1 items-center gap-4 rounded-2xl border-2 bg-md3-surface px-[18px] py-4 min-[801px]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_220px]"
        :class="
          selectedKey === fare.key
            ? 'border-md3-primary bg-md3-primary/5'
            : 'border-transparent shadow-[inset_0_0_0_1px_rgba(106,109,117,0.28)]'
        "
      >
        <template v-if="fare.tourPackage.flight && fare.tourPackage.flight.fareKnown !== false">
          <div>
            <p class="mb-1 mt-0 text-sm text-md3-onSurfaceVariant">Перелёт туда</p>
            <p
              class="m-0 flex items-center gap-2 text-[15px] leading-[1.4]"
              :class="
                fare.tourPackage.flight.refundable ? 'text-md3-green' : 'text-md3-onSurfaceVariant'
              "
            >
              <v-icon
                :icon="fare.tourPackage.flight.refundable ? mdiRefresh : mdiCloseCircleOutline"
                size="18"
              />
              {{ fare.tourPackage.flight.refundable ? 'Возвратный' : 'Невозвратный' }}
            </p>
            <p
              class="mt-1.5 flex items-center gap-2 text-[15px] leading-[1.4]"
              :class="
                fare.tourPackage.flight.withBaggage ? 'text-md3-green' : 'text-md3-onSurfaceVariant'
              "
            >
              <v-icon
                :icon="fare.tourPackage.flight.withBaggage ? mdiBagSuitcase : mdiBagSuitcaseOff"
                size="18"
              />
              {{
                baggageText(
                  fare.tourPackage.flight.withBaggage,
                  fare.tourPackage.flight.refundable,
                )
              }}
            </p>
          </div>
          <div>
            <p class="mb-1 mt-0 text-sm text-md3-onSurfaceVariant">Перелёт обратно</p>
            <p
              class="m-0 flex items-center gap-2 text-[15px] leading-[1.4]"
              :class="
                fare.tourPackage.flight.backRefundable
                  ? 'text-md3-green'
                  : 'text-md3-onSurfaceVariant'
              "
            >
              <v-icon
                :icon="fare.tourPackage.flight.backRefundable ? mdiRefresh : mdiCloseCircleOutline"
                size="18"
              />
              {{ fare.tourPackage.flight.backRefundable ? 'Возвратный' : 'Невозвратный' }}
            </p>
            <p
              class="mt-1.5 flex items-center gap-2 text-[15px] leading-[1.4]"
              :class="
                fare.tourPackage.flight.backWithBaggage
                  ? 'text-md3-green'
                  : 'text-md3-onSurfaceVariant'
              "
            >
              <v-icon
                :icon="
                  fare.tourPackage.flight.backWithBaggage ? mdiBagSuitcase : mdiBagSuitcaseOff
                "
                size="18"
              />
              {{
                baggageText(
                  fare.tourPackage.flight.backWithBaggage,
                  fare.tourPackage.flight.backRefundable,
                )
              }}
            </p>
          </div>
        </template>
        <p
          v-else
          class="m-0 text-md3-onSurfaceVariant min-[801px]:col-span-2"
        >
          Тариф уточняется
        </p>
        <div
          class="flex items-center justify-between gap-4 border-t border-md3-outlineVariant/40 pt-3 min-[801px]:justify-end min-[801px]:border-l min-[801px]:border-t-0 min-[801px]:pl-4 min-[801px]:pt-0"
        >
          <p class="m-0 flex flex-col items-end gap-0.5">
            <span
              v-if="fare.tourPackage.priceKnown !== false"
              class="whitespace-nowrap text-lg font-bold text-md3-onSurface"
            >
              {{ formatMoney(fare.tourPackage.totalPrice) }}
            </span>
            <span v-else class="whitespace-nowrap text-sm text-md3-onSurfaceVariant">
              Цена по запросу
            </span>
            <span
              v-if="(fareDelta(fare) ?? 0) > 0"
              class="whitespace-nowrap text-sm text-md3-onSurfaceVariant"
            >
              + {{ formatRubles(fareDelta(fare) ?? 0) }} к минимуму
            </span>
          </p>
          <v-btn
            type="button"
            :disabled="selectedKey === fare.key"
            @click="emit('select', fare.key)"
          >
            {{ selectedKey === fare.key ? 'Выбрано' : 'Выбрать билет' }}
          </v-btn>
        </div>
      </article>
    </section>

    <section v-if="selectedKey && selected && transfers.length" class="flex flex-col gap-2.5">
      <h2 class="mb-0 mt-2 text-[22px] font-bold text-md3-onSurface">Трансфер</h2>
      <p class="m-0 text-sm text-md3-onSurfaceVariant">
        {{
          transferRequired
            ? 'Нужно выбрать один вариант, он входит в итог'
            : 'Выберите трансфер или оставьте поездку без него'
        }}
      </p>
      <v-radio-group
        class="[&_.transfer-option]:rounded-2xl [&_.transfer-option]:border [&_.transfer-option]:border-md3-outlineVariant [&_.transfer-option]:px-[18px] [&_.transfer-option]:py-3.5 [&_.transfer-option.v-selection-control--dirty]:border-md3-primary [&_.transfer-option.v-selection-control--dirty]:shadow-[inset_0_0_0_1px_var(--md3-primary)] [&_.v-label]:flex-1 [&_.v-label]:font-normal [&_.v-label]:opacity-100 [&_.v-selection-control-group]:gap-3"
        :model-value="transferChoice === null ? '' : transferChoice"
        color="primary"
        hide-details
        @update:model-value="emit('transfer', $event ? String($event) : null)"
      >
        <v-radio v-if="!transferRequired" class="transfer-option" value="" density="comfortable">
          <template #label>
            <span class="flex w-full items-center justify-between gap-4">
              <span class="min-w-0 text-[13px] font-normal leading-[1.4] text-md3-onSurface min-[801px]:text-[15px]">
                Без трансфера
              </span>
              <span
                class="shrink-0 whitespace-nowrap text-[13px] font-normal text-md3-onSurface min-[801px]:text-[15px]"
              >
                0 ₽
              </span>
            </span>
          </template>
        </v-radio>
        <v-radio
          v-for="transfer of transfers"
          :key="transfer.id"
          class="transfer-option"
          :value="transfer.id"
          density="comfortable"
        >
          <template #label>
            <span class="flex w-full items-center justify-between gap-4">
              <span class="min-w-0 text-[13px] font-normal leading-[1.4] text-md3-onSurface min-[801px]:text-[15px]">
                {{ transfer.name }}
              </span>
              <span
                class="shrink-0 whitespace-nowrap text-[13px] font-normal text-md3-onSurface min-[801px]:text-[15px]"
              >
                {{ formatMoney(transfer.price) }}
              </span>
            </span>
          </template>
        </v-radio>
      </v-radio-group>
    </section>

    <section
      v-if="selected"
      class="flex flex-col gap-3 rounded-[20px] border border-md3-outlineVariant/40 bg-md3-surface p-4 md:flex-row md:items-center md:justify-between"
    >
      <div class="flex w-full items-center justify-between gap-3 md:min-w-48 md:flex-1">
        <span class="m-0 leading-[1.45] text-md3-onSurfaceVariant">
          Итого за {{ formatDays(selected.tourPackage.nights) }}
        </span>
        <strong class="text-[22px] text-md3-primary">{{ formatMoney(total) }}</strong>
      </div>
      <v-btn
        class="w-full md:w-auto min-w-[200px]"
        color="primary"
        :disabled="!canContinue"
        @click="emit('continue')"
      >
        Далее
      </v-btn>
    </section>
  </div>
</template>
