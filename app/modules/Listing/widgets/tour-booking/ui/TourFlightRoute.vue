<script setup lang="ts">
  import { mdiAirplane } from '@mdi/js';
  import type { AleanTourFlightLeg } from '#shared/types/dto/alean-tour-availability.dto';

  const props = defineProps<{
    legs: AleanTourFlightLeg[];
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

  const views = computed(() =>
    props.legs.map((leg) => ({
      carrier: leg.carrier || 'Рейс',
      duration: formatDuration(leg.duration),
      from: point(leg, 'departure'),
      to: point(leg, 'arrival'),
    })),
  );
</script>

<template>
  <article class="flight-card">
    <div class="flight-card__legs">
      <p v-if="!views.length" class="flight-card__missing">Рейс уточняется</p>
        <div v-for="(leg, index) of views" :key="index" class="leg">
          <p class="leg__carrier">{{ leg.carrier }}</p>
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
  </article>
</template>

<style scoped lang="scss">
  .flight-card {
    width: 100%;
    padding: 22px 22px 20px;
    border: 1px solid #e4e7ef;
    border-radius: 20px;
    background: #fff;
    text-align: left;

    &__legs {
      display: flex;
      min-width: 0;
      flex: 1;
      flex-direction: column;
      gap: 26px;
      justify-content: center;
    }

    &__missing {
      margin: 0;
      color: #6d7180;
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
      color: #2f3138;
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
    }

    .leg {
      grid-template-columns: minmax(0, 1fr) minmax(96px, 0.85fr) minmax(0, 1fr);
      column-gap: 12px;

      &__carrier {
        grid-column: 1 / -1;
        margin-bottom: 8px;
      }
    }
  }
</style>
