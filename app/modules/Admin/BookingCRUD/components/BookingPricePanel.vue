<script setup lang="ts">
    import type { HotelBookingOffer } from '~/modules/Listing/entities/booking/model/checkout.types';
  import BookingErrorAlert from '~/modules/Admin/BookingCRUD/components/BookingErrorAlert.vue';
  import type { BookingPriceView } from '~/modules/Admin/BookingCRUD/composables/useBookingCrud';
  
  const props = defineProps<{
    isAlean: boolean;
    offers: HotelBookingOffer[];
    offersLoading: boolean;
    offersError: string;
    offerMissing: boolean;
    priceLoading: boolean;
    priceError: string;
    calculatedPrice: BookingPriceView | null;
    customTotal: number | null;
    customPrepay: number | null;
    effectiveTotal: number | null;
    effectivePrepay: number | null;
    effectiveDaily: number | null;
    stayNights: number;
    hasRoomChoice: boolean;
    roomSelected: boolean;
    datesReady: boolean;
    formatAccommodation: (value: string) => string;
  }>();

  const selectedOfferKey = defineModel<string | null>('selectedOfferKey', { required: true });
  const manualPacketName = defineModel<string>('manualPacketName', { required: true });
  const manualPlacingName = defineModel<string>('manualPlacingName', { required: true });

  const emit = defineEmits<{
    totalInput: [value: string | number | null];
    prepayInput: [value: string | number | null];
    resetPrices: [];
  }>();

  const priceFormatter = new Intl.NumberFormat('ru-RU');

  function money(value: number | null) {
    if (value == null) return '—';
    return `${priceFormatter.format(value)} ₽`;
  }

  function nightsLabel(count: number) {
    const mod10 = count % 10;
    const mod100 = count % 100;

    if (mod10 === 1 && mod100 !== 11) return `${count} ночь`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} ночи`;
    return `${count} ночей`;
  }

  const showCustomReset = () => props.customTotal != null || props.customPrepay != null;
  const waitingForInput = () => !props.calculatedPrice && !props.offersError && !props.priceError;
  const manualOffer = () =>
    props.isAlean &&
    props.datesReady &&
    (!props.hasRoomChoice || props.roomSelected) &&
    !props.offersLoading &&
    !props.offers.length;
</script>

<template>
  <section class="price-card" aria-label="Стоимость">
    <div class="price-card__body">
      <h2 class="price-card__title">Стоимость</h2>

      <div v-if="offersLoading || priceLoading" class="price-wait">
        <p>Считаем стоимость</p>
        <div class="mt-2.5 h-1 w-full animate-pulse rounded bg-primary-200" />
      </div>

      <BookingErrorAlert
        v-else-if="offersError || priceError"
        type="warning"
        :message="offersError || priceError"
      />

      <div v-else-if="isAlean && offers.length" class="offers" role="radiogroup">
        <label
          v-for="offer in offers"
          :key="offer.offerKey"
          class="offer"
          :class="{ 'is-selected ring-2 ring-primary-700': selectedOfferKey === offer.offerKey }"
        >
          <input
            v-model="selectedOfferKey"
            class="offer__radio"
            type="radio"
            name="booking-offer"
            :value="offer.offerKey"
          />
          <span class="offer__body">
            <span class="offer__top">
              <span class="offer__price">{{ money(offer.totalPrice) }}</span>
              <span class="offer__nights">{{ nightsLabel(offer.nightsCount) }}</span>
            </span>
            <span class="offer__meta">{{ offer.packetName }}</span>
            <span class="offer__placing">{{ formatAccommodation(offer.placingName) }}</span>
          </span>
        </label>
      </div>

      <dl v-else-if="!isAlean && calculatedPrice" class="quote">
        <div class="quote__row">
          <dt>{{ nightsLabel(calculatedPrice.nightsCount) }}</dt>
          <dd>{{ money(calculatedPrice.dailyPrice) }} за ночь</dd>
        </div>
        <div class="quote__row">
          <dt>Предоплата</dt>
          <dd>{{ money(calculatedPrice.prepay) }}</dd>
        </div>
        <div class="quote__row">
          <dt>При заселении</dt>
          <dd>{{ money(calculatedPrice.atCheckIn) }}</dd>
        </div>
      </dl>

      <p v-else-if="waitingForInput() && !manualOffer()" class="price-wait">
        {{
          hasRoomChoice && !roomSelected
            ? 'Сначала выберите номер, затем даты и гостей.'
            : 'Выберите даты и гостей, чтобы увидеть стоимость.'
        }}
      </p>

      <div v-if="manualOffer()" class="manual">
        <p>Alean не вернул варианты. Укажите цену, бронь можно сохранить без пакета.</p>
        <div class="manual__fields">
          <UFormField label="Пакет" class="min-w-0 w-full">
            <UInput v-model="manualPacketName" class="w-full" />
          </UFormField>
          <UFormField label="Размещение" class="min-w-0 w-full">
            <UInput v-model="manualPlacingName" class="w-full" />
          </UFormField>
        </div>
      </div>

      <p v-if="offerMissing" class="price-note">
        Сохранённый тариф больше недоступен. Выберите другой или оставьте свою сумму.
      </p>

      <div class="override">
        <p class="override__title">Своя сумма</p>
        <p class="override__hint">Пустые поля оставляют расчёт.</p>
        <div class="override__fields">
          <UFormField label="Итого, ₽" class="min-w-0 w-full">
            <UInput
              class="w-full"
              :model-value="customTotal ?? undefined"
              type="number"
              min="0"
              :placeholder="calculatedPrice ? String(calculatedPrice.totalPrice) : ''"
              @update:model-value="emit('totalInput', $event)"
            >
              <template v-if="customTotal != null" #trailing>
                <UButton
                  type="button"
                  color="neutral"
                  variant="ghost"
                  square
                  size="xs"
                  aria-label="Очистить"
                  @click="emit('totalInput', null)"
                >
                  <UIcon name="i-lucide-x" class="size-4" />
                </UButton>
              </template>
            </UInput>
          </UFormField>
          <UFormField label="Предоплата, ₽" class="min-w-0 w-full">
            <UInput
              class="w-full"
              :model-value="customPrepay ?? undefined"
              type="number"
              min="0"
              :placeholder="calculatedPrice ? String(calculatedPrice.prepay) : ''"
              @update:model-value="emit('prepayInput', $event)"
            >
              <template v-if="customPrepay != null" #trailing>
                <UButton
                  type="button"
                  color="neutral"
                  variant="ghost"
                  square
                  size="xs"
                  aria-label="Очистить"
                  @click="emit('prepayInput', null)"
                >
                  <UIcon name="i-lucide-x" class="size-4" />
                </UButton>
              </template>
            </UInput>
          </UFormField>
        </div>
        <UButton
          v-if="showCustomReset()"
          class="override__reset"
          size="sm"
          variant="ghost"
          color="primary"
          type="button"
          @click="emit('resetPrices')"
        >
          Вернуть расчёт
        </UButton>
      </div>
    </div>

    <div class="price-band">
      <div class="price-band__row">
        <span
          >К сохранению<span v-if="stayNights">, {{ nightsLabel(stayNights) }}</span></span
        >
        <strong>{{ money(effectiveTotal) }}</strong>
      </div>
      <div class="price-band__meta">
        <span>{{ money(effectiveDaily) }} за ночь</span>
        <span>предоплата {{ money(effectivePrepay) }}</span>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
  .price-card {
    overflow: hidden;
    border: 1px solid var(--neutral-300);
    border-radius: 16px;
    background: #ffffff;
  }

  .price-card__body {
    padding: 16px 16px 14px;
  }

  .price-card__title,
  .price-wait,
  .override__title,
  .override__hint,
  .manual p,
  .price-note {
    margin: 0;
  }

  .price-card__title {
    margin-bottom: 12px;
    font-size: 16px;
    font-weight: 600;
    line-height: 1.3;
    color: #1b1b21;
  }

  .price-wait {
    font-size: 14px;
    line-height: 1.45;
    color: #1b1b21;
  }

  .quote {
    margin: 0;
  }

  .quote__row {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding: 8px 0;
    border-top: 1px solid var(--neutral-300);
  }

  .quote__row:first-child {
    padding-top: 0;
    border-top: 0;
  }

  .quote dt,
  .quote dd {
    margin: 0;
    font-size: 14px;
    line-height: 1.4;
  }

  .quote dt {
    color: var(--secondary-500);
  }

  .quote dd {
    font-weight: 600;
    color: #1b1b21;
    text-align: right;
  }

  .offers {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .offer {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 10px 12px 10px 8px;
    border: 1px solid var(--neutral-300);
    border-radius: 12px;
    background: #ffffff;
    cursor: pointer;
  }

  .offer.is-selected {
    border-color: var(--primary-700);
    background: var(--primary-100);
  }

  .offer:focus-within {
    outline: 2px solid var(--primary-700);
    outline-offset: 2px;
  }

  .offer__radio {
    flex: 0 0 auto;
    width: 16px;
    height: 16px;
    margin-top: 4px;
    accent-color: var(--primary-700);
  }

  .offer__body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-width: 0;
  }

  .offer__top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .offer__price {
    font-size: 16px;
    font-weight: 600;
    line-height: 1.3;
    color: #1b1b21;
  }

  .offer__nights,
  .offer__meta,
  .offer__placing {
    font-size: 13px;
    line-height: 1.4;
    color: var(--secondary-500);
  }

  .offer__placing {
    color: #1b1b21;
  }

  .manual,
  .price-note {
    margin-top: 12px;
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--neutral-50);
    color: #1b1b21;
    font-size: 13px;
    line-height: 1.45;
  }

  .manual__fields,
  .override__fields {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 8px;

    @media (min-width: 520px) {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  .manual__fields {
    margin-top: 10px;
  }

  .override {
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid var(--neutral-300);
  }

  .override__title {
    font-size: 14px;
    font-weight: 600;
    line-height: 1.3;
    color: #1b1b21;
  }

  .override__hint {
    margin-top: 2px;
    margin-bottom: 10px;
    font-size: 13px;
    line-height: 1.4;
    color: var(--secondary-500);
  }

  .override__reset {
    margin-top: 4px;
    padding-right: 0;
    padding-left: 0;
  }

  .price-band {
    padding: 14px 16px 16px;
    background: var(--primary-100);
    color: var(--primary-800);
  }

  .price-band__row,
  .price-band__meta {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .price-band__row {
    font-size: 14px;
    line-height: 1.3;
  }

  .price-band__row strong {
    font-size: 22px;
    font-weight: 600;
    letter-spacing: -0.03em;
  }

  .price-band__meta {
    margin-top: 4px;
    font-size: 13px;
    line-height: 1.4;
  }

  @media (min-width: 1024px) {
    .price-card {
      position: sticky;
      top: 16px;
    }
  }
</style>
