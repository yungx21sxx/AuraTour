<script setup lang="ts">
  import { mdiAirplane } from '@mdi/js';
  import type { AleanTourFlightLeg } from '#shared/types/dto/alean-tour-availability.dto';
  import type { TourFlightRow } from '~/modules/Listing/features/tour-booking';

  const props = defineProps<{
    rows: TourFlightRow[];
    selectedKey: string | null;
    basePrice: number;
  }>();

  const emit = defineEmits<{
    select: [key: string];
    choose: [key: string];
  }>();

  const months = [
    'янв.',
    'фев.',
    'мар.',
    'апр.',
    'мая',
    'июн.',
    'июл.',
    'авг.',
    'сен.',
    'окт.',
    'ноя.',
    'дек.',
  ];

  function legs(row: TourFlightRow) {
    const flight = row.tourPackage.flight;

    if (!flight) {
      return [];
    }

    return [flight.outbound, flight.inbound];
  }

  function knownPrice(row: TourFlightRow) {
    return row.tourPackage.priceKnown === false ? null : row.tourPackage.totalPrice;
  }

  function formatMoney(total: number) {
    return `${total.toLocaleString('ru-RU')} ₽`;
  }

  function formatDelta(total: number | null) {
    if (total == null || props.basePrice <= 0) {
      return '';
    }

    const delta = total - props.basePrice;

    if (delta <= 0) {
      return '';
    }

    return `+ ${delta.toLocaleString('ru-RU')} ₽ к минимуму`;
  }

  function formatShortDate(value: string) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    const month = match ? months[Number(match[2]) - 1] : '';

    if (!match || !month) {
      return value;
    }

    return `${match[3]} ${month}`;
  }

  function formatDuration(value: string) {
    const match = /^(\d{1,2}):(\d{2})/.exec(value.trim());

    if (!match) {
      return value.trim();
    }

    const hours = Number(match[1]);
    const minutes = Number(match[2]);

    return [hours ? `${hours} ч` : '', minutes ? `${minutes} м` : ''].filter(Boolean).join(' ');
  }

  function flightNumberLabel(value: string) {
    const number = value.trim();

    if (!number || /^рейс\b/i.test(number)) {
      return number;
    }

    return `Рейс №${number.replace(/^№\s*/, '')}`;
  }

  function airportName(value: string) {
    return value.replace(/^аэропорт\s+/i, '').trim();
  }

  function point(leg: AleanTourFlightLeg, kind: 'departure' | 'arrival') {
    const airport = kind === 'departure' ? leg.departureAirport : leg.arrivalAirport;
    const time = kind === 'departure' ? leg.departureTime : leg.arrivalTime;

    return {
      time,
      airport: airportName(airport),
      date: formatShortDate(leg.date),
      number: flightNumberLabel(leg.flightNumber),
    };
  }

  const cards = computed(() =>
    props.rows.map((row) => {
      const price = knownPrice(row);

      return {
        key: row.key,
        price,
        priceLabel: price == null ? null : formatMoney(price),
        delta: formatDelta(price),
        legs: legs(row).map((leg) => ({
          carrier: leg.carrier || 'Рейс',
          duration: formatDuration(leg.duration),
          from: point(leg, 'departure'),
          to: point(leg, 'arrival'),
        })),
      };
    }),
  );
</script>

<template>
  <div class="flight-list">
    <p v-if="!cards.length" class="flight-list__empty">Нет рейсов</p>
    <article
      v-for="card of cards"
      :key="card.key"
      class="flight-card"
      :class="{ 'flight-card--selected': selectedKey === card.key }"
      @click="emit('select', card.key)"
    >
      <div class="flight-card__body">
        <div class="flight-card__legs">
          <p v-if="!card.legs.length" class="flight-card__missing">Рейс уточняется</p>
          <div v-for="(leg, index) of card.legs" :key="index" class="leg">
            <p class="leg__carrier text-md3-primary">{{ leg.carrier }}</p>
            <div class="leg__point leg__point--from">
              <span class="leg__time">{{ leg.from.time || '—' }}</span>
              <template v-if="leg.from.airport">
                <span class="leg__label">Аэропорт</span>
                <span class="leg__airport">{{ leg.from.airport }}</span>
              </template>
              <span v-if="leg.from.date" class="leg__meta">{{ leg.from.date }}</span>
              <span v-if="leg.from.number" class="leg__meta">{{ leg.from.number }}</span>
            </div>
            <div class="leg__track">
              <div class="leg__line" aria-hidden="true">
                <span class="leg__dot" />
                <span class="leg__rule" />
                <v-icon class="leg__plane" :icon="mdiAirplane" size="16" />
                <span class="leg__rule" />
                <span class="leg__dot" />
              </div>
              <span v-if="leg.duration" class="leg__duration">{{ leg.duration }}</span>
            </div>
            <div class="leg__point leg__point--to">
              <span class="leg__time">{{ leg.to.time || '—' }}</span>
              <template v-if="leg.to.airport">
                <span class="leg__label">Аэропорт</span>
                <span class="leg__airport">{{ leg.to.airport }}</span>
              </template>
              <span v-if="leg.to.date" class="leg__meta">{{ leg.to.date }}</span>
              <span v-if="leg.to.number" class="leg__meta">{{ leg.to.number }}</span>
            </div>
          </div>
        </div>

        <div class="flight-card__aside">
          <p class="flight-card__price">
            <template v-if="card.priceLabel">
              <span class="flight-card__delta">{{ card.priceLabel }}</span>
              <span class="flight-card__hint">тур с проживанием</span>
              <span v-if="card.delta" class="flight-card__hint">{{ card.delta }}</span>
            </template>
            <span v-else class="flight-card__delta">Цена по запросу</span>
          </p>
          <v-btn type="button" @click.stop="emit('choose', card.key)">
            Выбрать билет
          </v-btn>
        </div>
      </div>
    </article>
  </div>
</template>

<style scoped lang="scss">
  .flight-list {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 12px;

    &__empty,
    .flight-card__missing {
      margin: 0;
      color: #6d7180;
    }

    &__empty {
      padding: 24px;
      border: 1px solid #e6e9f0;
      border-radius: 20px;
      background: #fff;
      font-weight: 600;
    }
  }

  .flight-card {
    width: 100%;
    padding: 22px 22px 20px;
    border: 1px solid #e4e7ef;
    border-radius: 20px;
    background: #fff;
    text-align: left;
    cursor: pointer;

    &--selected {
      border-color: #b9a7f5;
      box-shadow: inset 0 0 0 1px #b9a7f5;
    }

    &__body {
      display: flex;
      align-items: stretch;
      gap: 8px;
    }

    &__legs {
      display: flex;
      min-width: 0;
      flex: 1;
      flex-direction: column;
      gap: 26px;
      justify-content: center;
    }

    &__aside {
      display: flex;
      width: 188px;
      flex: none;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 16px;
      margin-left: 4px;
      padding-left: 20px;
      border-left: 1px solid #eceef3;
    }

    &__price {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2px;
      margin: 0;
    }

    &__delta {
      color: #2a2c33;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.02em;
      line-height: 1.15;
      white-space: nowrap;
    }

    &__hint {
      color: #8d909a;
      font-size: 13px;
      line-height: 1.3;
    }

    &__choose {
      min-height: 42px;
      padding: 0 18px;
      border: 0;
      border-radius: 999px;
      background: linear-gradient(100deg, #7b5cff 0%, #6a7bff 52%, #3db8e4 100%);
      color: #fff;
      font-size: 15px;
      font-weight: 600;
      line-height: 1;
      white-space: nowrap;
      cursor: pointer;

      &:focus-visible {
        outline: 2px solid #7b5cff;
        outline-offset: 3px;
      }
    }
  }

  .leg {
    display: grid;
    grid-template-columns: 30px minmax(0, 1fr) minmax(168px, 1.55fr) minmax(0, 1fr);
    align-items: start;
    column-gap: 20px;

    &__carrier {
      display: flex;
      min-height: 26px;
      align-items: center;
      margin: 0;
      font-size: 16px;
      font-weight: 650;
      line-height: 1.2;
    }

    &__point {
      display: flex;
      min-width: 0;
      flex-direction: column;

      &--from {
        align-items: flex-end;
        text-align: right;
      }

      &--to {
        align-items: flex-start;
        text-align: left;
      }
    }

    &__time {
      color: #2a2c33;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.03em;
      line-height: 26px;
    }

    &__label,
    &__meta {
      color: #8d909a;
      font-size: 13px;
      line-height: 1.35;
    }

    &__label {
      margin-top: 6px;
    }

    &__airport {
      color: #3a3d46;
      font-size: 15px;
      font-weight: 500;
      line-height: 1.3;
      overflow-wrap: anywhere;
    }

    &__track {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    &__line {
      display: flex;
      width: 100%;
      height: 26px;
      align-items: center;
      color: #c5cedf;
    }

    &__dot {
      width: 8px;
      height: 8px;
      flex: none;
      border-radius: 50%;
      background: #d7deee;
    }

    &__rule {
      height: 1px;
      flex: 1;
      background: #dfe4ef;
    }

    &__plane {
      flex: none;
      margin: 0 2px;
    }

    &__duration {
      margin-top: 6px;
      padding: 3px 8px;
      border-radius: 8px;
      background: #eef1f8;
      color: #7e8696;
      font-size: 12px;
      font-weight: 500;
      line-height: 1.3;
      white-space: nowrap;
    }
  }

  @media (max-width: 860px) {
    .flight-card {
      padding: 18px 16px;

      &__body {
        flex-direction: column;
        gap: 18px;
      }

      &__aside {
        width: 100%;
        flex-direction: row;
        justify-content: space-between;
        margin-left: 0;
        padding-top: 16px;
        padding-left: 0;
        border-top: 1px solid #eceef3;
        border-left: 0;
      }

      &__price {
        align-items: flex-start;
      }
    }

    .leg {
      grid-template-columns: minmax(0, 1fr) minmax(96px, 0.85fr) minmax(0, 1fr);
      column-gap: 12px;

      &__carrier {
        grid-column: 1 / -1;
        margin-bottom: 8px;
      }

      &__point--from {
        align-items: flex-start;
        text-align: left;
      }
    }
  }
</style>
