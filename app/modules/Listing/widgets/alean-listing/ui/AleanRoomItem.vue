<script setup lang="ts">
  import {
    mdiAirplane,
    mdiArrowRight,
    mdiBagSuitcase,
    mdiBagSuitcaseOff,
    mdiBedOutline,
    mdiCalendarMonthOutline,
    mdiCar,
    mdiCarOutline,
    mdiChevronDown,
    mdiDoorOpen,
    mdiInformationOutline,
    mdiRefresh,
    mdiSilverwareForkKnife,
    mdiWeatherNight,
  } from '@mdi/js';
  import type { RoomCategory } from '#shared/types/response/alean.response';
  import type { AleanTourFlightLeg } from '#shared/types/dto/alean-tour-availability.dto';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import RoomPhotoSlider from '~/modules/Listing/widgets/gallery/ui/RoomPhotoSlider.vue';
  import useBookingCheckoutNavigation from '~/modules/Listing/features/booking-checkout-navigation/model/useBookingCheckoutNavigation';
  import { useListingPageContext } from '~/modules/Listing/features/listing-session';
  import type { AleanTourQuotedPackage } from '~/modules/Listing/entities/listing/lib/quoteAleanTour';
  import { formatStayQuery } from '#shared/booking/stayQuery';
  import { formatDays, getPlacesString } from '#shared/utils/wordForms';
  import InfoRow from '../../listing-page/ui/InfoRow.vue';
  import ContentTree from './ContentTree.vue';

  const { openHotelCheckout } = useBookingCheckoutNavigation();
  const { document, stay } = useListingPageContext();
  const route = useRoute();
  const router = useRouter();

  const props = defineProps<{
    room: RoomCategory;
    tourPackages?: AleanTourQuotedPackage[];
    tourRoomKey?: string;
    departCityName?: string | null;
  }>();

  const isTourOffer = computed(() => props.tourPackages != null);

  function formatAccommodationString(input: string): string {
    return (
      input
        // Добавляем пробел между цифрой и словом (если его нет)
        .replace(/(\d)([а-яА-Я])/g, '$1 $2')
        // Добавляем пробел до "на дополнительное место", если его нет
        .replace(/\s*\+\s*/g, ' + ')
        // Убираем лишние пробелы по краям
        .replace(/\s+/g, ' ')
        .trim()
    );
  }

  function formatTourDate(value: string): string {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);

    if (!match) {
      return value;
    }

    return `${match[3]}.${match[2]}.${match[1]}`;
  }

  function baggageLabel(included: boolean) {
    return included ? 'багаж включён' : 'без багажа';
  }

  function refundLabel(refundable: boolean) {
    return refundable ? 'возвратный' : 'невозвратный';
  }

  function roomsAvailableLabel(count: number): string {
    const absoluteCount = Math.abs(count);
    const lastDigit = absoluteCount % 10;
    const lastTwoDigits = absoluteCount % 100;
    let noun = 'номеров';

    if (lastDigit === 1 && lastTwoDigits !== 11) {
      noun = 'номер';
    } else if ([2, 3, 4].includes(lastDigit) && ![12, 13, 14].includes(lastTwoDigits)) {
      noun = 'номера';
    }

    return `Свободно ${count} ${noun}`;
  }

  function formatMoney(value: number) {
    return `${value.toLocaleString('ru-RU')} ₽`;
  }

  function tourPackageKey(tourPackage: AleanTourQuotedPackage, index: number) {
    return [
      index,
      tourPackage.tourCid,
      tourPackage.flightId,
      tourPackage.checkIn,
      tourPackage.packetName,
      tourPackage.placing,
    ].join(':');
  }

  function flightLegTitle(leg: AleanTourFlightLeg) {
    return [formatTourDate(leg.date), leg.carrier, leg.flightNumber].filter(Boolean).join(' · ');
  }

  const headerOffer = computed(() => {
    if (isTourOffer.value) {
      const tourPackage = props.tourPackages?.[0];

      if (!tourPackage) {
        return null;
      }

      return {
        totalPrice: tourPackage.totalPrice,
        nightsCount: tourPackage.nights,
      };
    }

    const price = props.room.calculatedPrices?.[0];

    if (!price) {
      return null;
    }

    return {
      totalPrice: price.totalPrice,
      nightsCount: price.nightsCount,
    };
  });

  function readQueryString(value: unknown) {
    const raw = Array.isArray(value) ? value[0] : value;

    if (raw == null) {
      return null;
    }

    const text = String(raw).trim();

    return text || null;
  }

  function chooseFlight(tourPackage: AleanTourQuotedPackage) {
    const listing = document.value?.source === 'ALEAN' ? document.value.listing : null;
    const departCityCid = readQueryString(route.query.departCityCid);

    if (!listing?.CID || !props.tourRoomKey || !departCityCid) {
      return;
    }

    const stayQuery = formatStayQuery(stay.value);
    const query: Record<string, string | string[]> = {
      cid: listing.CID,
      roomKey: props.tourRoomKey,
      departCityCid,
    };

    if (tourPackage.tourCid) {
      query.tourCid = tourPackage.tourCid;
    }

    for (const [key, value] of Object.entries(stayQuery)) {
      query[key] = Array.isArray(value) ? value.map(String) : String(value);
    }

    void navigateTo(
      {
        path: '/booking/tour',
        query,
      },
      {
        open: {
          target: '_blank',
        },
      },
    );
  }

  function bookOffer(price: { packetId: string; roomPlacingId: string }) {
    void openHotelCheckout(props.room.id, {
      packetId: price.packetId,
      roomPlacingId: price.roomPlacingId,
    });
  }
</script>

<template>
  <v-expansion-panel :key="room.id" tag="div">
    <v-expansion-panel-title>
      <div class="w-full flex-1">
        <h3 class="mb-1 text-base md:text-lg font-semibold text-md3-onSurface">
          {{ room.RoomCategoryName || room.RoomCategoryShortName }}
        </h3>
        <div
          v-if="room.BaseSeatQuantity || room.RoomArea"
          class="flex gap-4 text-sm text-md3-onSurfaceVariant"
        >
          <span v-if="room.BaseSeatQuantity">{{
            getPlacesString(parseInt(room.BaseSeatQuantity))
          }}</span>
          <span v-if="room.RoomArea">{{ room.RoomArea }} м<sup>2</sup></span>
        </div>
        <div
          v-if="headerOffer"
          class="mt-4 flex justify-between gap-4 max-md:flex-col md:items-center"
        >
          <div class="flex min-w-0 flex-1 items-center justify-between gap-3">
            <div>
              <div class="text-xl font-bold text-md3-primary">
                от {{ headerOffer.totalPrice.toLocaleString('ru-RU') }} ₽
              </div>
              <span class="text-sm text-md3-onSurfaceVariant"
                >Цена за {{ formatDays(headerOffer.nightsCount) }}</span
              >
            </div>
            <div
              v-if="isTourOffer"
              class="flex shrink-0 items-center gap-1 text-md3-primary"
              aria-hidden="true"
            >
              <v-icon :icon="mdiBedOutline" size="18" />
              <v-icon :icon="mdiAirplane" size="18" />
              <v-icon :icon="mdiCarOutline" size="18" />
            </div>
          </div>
          <div class="flex gap-4 max-md:flex-col-reverse max-md:gap-2">
            <v-btn variant="tonal">Подробнее</v-btn>
          </div>
        </div>
      </div>
    </v-expansion-panel-title>

    <v-expansion-panel-text>
      <div>
        <div
          v-if="isTourOffer && tourPackages?.length"
          class="flex flex-col gap-3 px-1 pb-4 pt-1"
          @click.stop
        >
          <p class="mb-0 text-[15px] font-semibold text-md3-primary">Варианты проживания</p>
          <article
            v-for="(tourPackage, index) of tourPackages"
            :key="tourPackageKey(tourPackage, index)"
            class="mt-4"
          >
            <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <p
                    v-if="tourPackage.tourName"
                    class="m-0 text-base font-semibold leading-snug text-md3-onSurface"
                  >
                    {{ tourPackage.tourName }}
                  </p>
                  <v-chip
                    v-if="tourPackage.confirmRequired"
                    size="x-small"
                    variant="tonal"
                    color="primary"
                  >
                    По запросу
                  </v-chip>
                </div>
                <p
                  v-if="tourPackage.packetName && tourPackage.packetName !== tourPackage.tourName"
                  class="mb-0 mt-1 text-sm text-md3-onSurfaceVariant"
                >
                  {{ tourPackage.packetName }}
                </p>
              </div>
              <div class="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:text-right">
                <div>
                  <p class="m-0 whitespace-nowrap text-xl font-bold text-md3-primary">
                    {{ formatMoney(tourPackage.totalPrice) }}
                  </p>
                  <p class="mb-0 mt-0.5 text-xs text-md3-onSurfaceVariant">
                    за {{ formatDays(tourPackage.nights) }}
                  </p>
                </div>
            
              </div>
             
            </div>
            <details class="group mt-4 w-full">
              <summary
                class="flex list-none flex-wrap items-center gap-2 [&::-webkit-details-marker]:hidden"
              >
                <v-btn
                  class="shrink-0"
                  color="primary"
                  aria-label="Забронировать тур"
                  :append-icon="mdiArrowRight"
                  :disabled="!tourRoomKey"
                  @click.stop="chooseFlight(tourPackage)"
                >
                  Забронировать
                </v-btn>
                <span
                  class="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg bg-md3-primaryContainer px-4 text-sm font-semibold text-md3-primary"
                >
                  Подробнее о туре
                  <v-icon
                    class="transition-transform duration-200 ease-in-out group-open:rotate-180"
                    :icon="mdiChevronDown"
                    size="18"
                  />
                </span>
              </summary>

              <div class="mt-3 flex flex-col gap-3">
                <div class="flex flex-wrap gap-2">
                  <v-chip
                    v-if="tourPackage.placing"
                    size="small"
                    variant="tonal"
                    :prepend-icon="mdiBedOutline"
                  >
                    {{ formatAccommodationString(tourPackage.placing) }}
                  </v-chip>
                  <v-chip size="small" variant="tonal" :prepend-icon="mdiCalendarMonthOutline">
                    {{ formatTourDate(tourPackage.checkIn) }} —
                    {{ formatTourDate(tourPackage.checkOut) }}
                  </v-chip>
                  <v-chip size="small" variant="tonal" :prepend-icon="mdiWeatherNight">
                    {{ formatDays(tourPackage.nights) }}
                  </v-chip>
                  <v-chip size="small" variant="tonal" color="primary" :prepend-icon="mdiDoorOpen">
                    {{ roomsAvailableLabel(tourPackage.available) }}
                  </v-chip>
                </div>
                <div v-if="tourPackage.mealServices?.length" class="flex flex-wrap gap-2">
                  <v-chip
                    v-for="meal of tourPackage.mealServices"
                    :key="meal.id"
                    size="small"
                    variant="tonal"
                    :prepend-icon="mdiSilverwareForkKnife"
                  >
                    {{ meal.name }}
                  </v-chip>
                </div>
                <ul
                  v-if="
                    tourPackage.services?.some(
                      (service) =>
                        !tourPackage.mealServices?.some((meal) => meal.id === service.id),
                    )
                  "
                  class="mb-0 flex list-none flex-col gap-1 p-0 text-sm text-md3-onSurfaceVariant"
                >
                  <li
                    v-for="service of tourPackage.services.filter(
                      (item) => !tourPackage.mealServices?.some((meal) => meal.id === item.id),
                    )"
                    :key="service.id"
                  >
                    {{ service.name }}
                    <span v-if="service.typeName"> · {{ service.typeName }}</span>
                  </li>
                </ul>
                <p
                  v-if="tourPackage.hotelOptionSpecial"
                  class="mb-0 flex items-start gap-2 text-sm text-md3-onSurfaceVariant"
                >
                  <v-icon
                    class="mt-0.5 shrink-0 text-md3-primary"
                    :icon="mdiInformationOutline"
                    size="16"
                  />
                  <span>{{ tourPackage.hotelOptionSpecial }}</span>
                </p>
                <ul class="flex flex-wrap gap-x-4 gap-y-2 p-0 text-sm text-md3-onSurface">
                  <li class="flex items-center gap-1.5">
                    <span
                      class="flex h-7 w-7 items-center justify-center rounded-full bg-md3-primaryContainer text-md3-primary"
                    >
                      <v-icon :icon="mdiAirplane" size="16" />
                    </span>
                    Перелёт
                  </li>
                  <li class="flex items-center gap-1.5">
                    <span
                      class="flex h-7 w-7 items-center justify-center rounded-full bg-md3-primaryContainer text-md3-primary"
                    >
                      <v-icon :icon="mdiCar" size="16" />
                    </span>
                    Трансфер
                  </li>
                  <li class="flex items-center gap-1.5">
                    <span
                      class="flex h-7 w-7 items-center justify-center rounded-full bg-md3-primaryContainer text-md3-primary"
                    >
                      <v-icon :icon="mdiBedOutline" size="16" />
                    </span>
                    Проживание
                  </li>
                </ul>

                <div
                  v-if="tourPackage.flight"
                  class="flex items-center gap-2.5 py-1 text-sm text-md3-onSurface"
                >
                  <v-icon
                    class="shrink-0 text-md3-primary"
                    :icon="mdiInformationOutline"
                    size="18"
                  />
                  <p class="m-0 leading-snug">
                    Показан самый выгодный рейс — на следующем шаге можно выбрать другой
                  </p>
                </div>

                <div
                  v-if="tourPackage.flight && (departCityName || tourPackage.flight.placeClass)"
                  class="flex flex-wrap gap-2"
                >
                  <v-chip
                    v-if="departCityName"
                    size="small"
                    variant="tonal"
                    :prepend-icon="mdiAirplane"
                  >
                    Вылет из {{ departCityName }}
                  </v-chip>
                  <v-chip v-if="tourPackage.flight.placeClass" size="small" variant="tonal">
                    {{ tourPackage.flight.placeClass }}
                  </v-chip>
                </div>

                <div v-if="tourPackage.flight" class="grid min-w-0 gap-3 sm:grid-cols-2">
                  <div
                    class="min-w-0 overflow-hidden rounded-2xl bg-md3-surfaceContainer p-3.5 max-[360px]:p-2.5"
                  >
                    <div class="mb-3 flex min-w-0 items-center justify-between gap-2">
                      <span
                        class="shrink-0 text-xs font-semibold uppercase tracking-wide text-md3-primary"
                        >Туда</span
                      >
                      <span class="min-w-0 truncate text-xs text-md3-onSurfaceVariant">
                        {{ flightLegTitle(tourPackage.flight.outbound) }}
                      </span>
                    </div>
                    <div class="flex min-w-0 items-center gap-1.5 max-[360px]:gap-1">
                      <div class="min-w-0 shrink">
                        <p
                          class="m-0 text-xl font-bold tabular-nums text-md3-onSurface max-[360px]:text-base"
                        >
                          {{ tourPackage.flight.outbound.departureTime || '—' }}
                        </p>
                        <p class="mb-0 mt-0.5 truncate text-xs text-md3-onSurfaceVariant">
                          {{ tourPackage.flight.outbound.departureAirport }}
                        </p>
                      </div>
                      <div
                        class="flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 max-[360px]:max-w-6"
                      >
                        <div class="flex w-full min-w-0 items-center gap-1 text-md3-primary">
                          <span
                            class="h-1.5 w-1.5 shrink-0 rounded-full bg-current max-[360px]:hidden"
                          />
                          <span
                            class="h-px min-w-0 flex-1 bg-md3-outlineVariant max-[360px]:hidden"
                          />
                          <v-icon class="shrink-0" :icon="mdiAirplane" size="14" />
                          <span
                            class="h-px min-w-0 flex-1 bg-md3-outlineVariant max-[360px]:hidden"
                          />
                          <span
                            class="h-1.5 w-1.5 shrink-0 rounded-full bg-current max-[360px]:hidden"
                          />
                        </div>
                        <span
                          v-if="tourPackage.flight.outbound.duration"
                          class="truncate text-[11px] text-md3-onSurfaceVariant max-[360px]:hidden"
                        >
                          {{ tourPackage.flight.outbound.duration }}
                        </span>
                      </div>
                      <div class="min-w-0 shrink text-right">
                        <p
                          class="m-0 text-xl font-bold tabular-nums text-md3-onSurface max-[360px]:text-base"
                        >
                          {{ tourPackage.flight.outbound.arrivalTime || '—' }}
                        </p>
                        <p class="mb-0 mt-0.5 truncate text-xs text-md3-onSurfaceVariant">
                          {{ tourPackage.flight.outbound.arrivalAirport }}
                        </p>
                      </div>
                    </div>
                    <div class="mt-3 flex flex-wrap gap-1.5">
                      <v-chip
                        size="x-small"
                        variant="tonal"
                        :prepend-icon="
                          tourPackage.flight.withBaggage ? mdiBagSuitcase : mdiBagSuitcaseOff
                        "
                      >
                        {{ baggageLabel(tourPackage.flight.withBaggage) }}
                      </v-chip>
                      <v-chip size="x-small" variant="tonal" :prepend-icon="mdiRefresh">
                        {{ refundLabel(tourPackage.flight.refundable) }}
                      </v-chip>
                    </div>
                  </div>

                  <div
                    class="min-w-0 overflow-hidden rounded-2xl bg-md3-surfaceContainer p-3.5 max-[360px]:p-2.5"
                  >
                    <div class="mb-3 flex min-w-0 items-center justify-between gap-2">
                      <span
                        class="shrink-0 text-xs font-semibold uppercase tracking-wide text-md3-primary"
                        >Обратно</span
                      >
                      <span class="min-w-0 truncate text-xs text-md3-onSurfaceVariant">
                        {{ flightLegTitle(tourPackage.flight.inbound) }}
                      </span>
                    </div>
                    <div class="flex min-w-0 items-center gap-1.5 max-[360px]:gap-1">
                      <div class="min-w-0 shrink">
                        <p
                          class="m-0 text-xl font-bold tabular-nums text-md3-onSurface max-[360px]:text-base"
                        >
                          {{ tourPackage.flight.inbound.departureTime || '—' }}
                        </p>
                        <p class="mb-0 mt-0.5 truncate text-xs text-md3-onSurfaceVariant">
                          {{ tourPackage.flight.inbound.departureAirport }}
                        </p>
                      </div>
                      <div
                        class="flex min-w-0 flex-1 flex-col items-center gap-1 px-0.5 max-[360px]:max-w-6"
                      >
                        <div class="flex w-full min-w-0 items-center gap-1 text-md3-primary">
                          <span
                            class="h-1.5 w-1.5 shrink-0 rounded-full bg-current max-[360px]:hidden"
                          />
                          <span
                            class="h-px min-w-0 flex-1 bg-md3-outlineVariant max-[360px]:hidden"
                          />
                          <v-icon class="shrink-0" :icon="mdiAirplane" size="14" />
                          <span
                            class="h-px min-w-0 flex-1 bg-md3-outlineVariant max-[360px]:hidden"
                          />
                          <span
                            class="h-1.5 w-1.5 shrink-0 rounded-full bg-current max-[360px]:hidden"
                          />
                        </div>
                        <span
                          v-if="tourPackage.flight.inbound.duration"
                          class="truncate text-[11px] text-md3-onSurfaceVariant max-[360px]:hidden"
                        >
                          {{ tourPackage.flight.inbound.duration }}
                        </span>
                      </div>
                      <div class="min-w-0 shrink text-right">
                        <p
                          class="m-0 text-xl font-bold tabular-nums text-md3-onSurface max-[360px]:text-base"
                        >
                          {{ tourPackage.flight.inbound.arrivalTime || '—' }}
                        </p>
                        <p class="mb-0 mt-0.5 truncate text-xs text-md3-onSurfaceVariant">
                          {{ tourPackage.flight.inbound.arrivalAirport }}
                        </p>
                      </div>
                    </div>
                    <div class="mt-3 flex flex-wrap gap-1.5">
                      <v-chip
                        size="x-small"
                        variant="tonal"
                        :prepend-icon="
                          tourPackage.flight.backWithBaggage
                            ? mdiBagSuitcase
                            : mdiBagSuitcaseOff
                        "
                      >
                        {{ baggageLabel(tourPackage.flight.backWithBaggage) }}
                      </v-chip>
                      <v-chip size="x-small" variant="tonal" :prepend-icon="mdiRefresh">
                        {{ refundLabel(tourPackage.flight.backRefundable) }}
                      </v-chip>
                    </div>
                  </div>
                </div>

                <div
                  v-if="tourPackage.transferName"
                  class="flex items-start gap-3 rounded-2xl bg-md3-surfaceContainer p-3.5"
                >
                  <span
                    class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-md3-primaryContainer text-md3-primary"
                  >
                    <v-icon :icon="mdiCar" size="18" />
                  </span>
                  <div class="min-w-0">
                    <p class="m-0 text-sm font-semibold text-md3-onSurface">Трансфер</p>
                    <p class="mb-0 mt-1 text-sm leading-snug text-md3-onSurfaceVariant">
                      {{ tourPackage.transferName }} ·
                      {{ formatMoney(tourPackage.transferPrice) }} · не входит в итог<span
                        v-if="tourPackage.transferRequired"
                      >
                        · обязательный</span
                      >
                    </p>
                  </div>
                </div>
              </div>
            </details>
          </article>
        </div>
        <div
          v-else-if="room.calculatedPrices?.length"
          class="flex flex-col gap-3 px-1 pb-4 pt-1"
          @click.stop
        >
          <p class="mb-0 text-[15px] font-semibold text-md3-onSurface">Варианты проживания</p>
          <article
            v-for="prices of room.calculatedPrices"
            :key="`${room.id}-${prices.packetId}-${prices.roomPlacingId}`"
            class="my-4"
          >
            <div class="flex flex-col gap-4 sm:flex-row sm:items-stretch sm:justify-between">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-center gap-2">
                  <p class="m-0 text-base font-semibold leading-snug text-md3-onSurface">
                    {{ prices.packetName || 'Проживание' }}
                  </p>
                  <v-chip
                    v-if="prices.confirmRequired"
                    size="x-small"
                    variant="tonal"
                    color="primary"
                  >
                    По запросу
                  </v-chip>
                </div>
                <div class="mt-3 flex flex-wrap gap-2">
                  <v-chip
                    v-if="prices.placingName"
                    size="small"
                    variant="tonal"
                    :prepend-icon="mdiBedOutline"
                  >
                    {{ formatAccommodationString(prices.placingName) }}
                  </v-chip>
                  <v-chip
                    v-if="prices.available != null"
                    size="small"
                    variant="tonal"
                    color="primary"
                    :prepend-icon="mdiDoorOpen"
                  >
                    {{ roomsAvailableLabel(prices.available) }}
                  </v-chip>
                  <v-chip size="small" variant="tonal" :prepend-icon="mdiWeatherNight">
                    {{ formatDays(prices.nightsCount) }}
                  </v-chip>
                </div>
                <div
                  v-if="prices.mealServices?.length"
                  class="mt-3 flex flex-wrap gap-2"
                >
                  <v-chip
                    v-for="meal of prices.mealServices"
                    :key="meal.id"
                    size="small"
                    variant="tonal"
                    :prepend-icon="mdiSilverwareForkKnife"
                  >
                    {{ meal.name }}
                  </v-chip>
                </div>
                <ul
                  v-if="
                    prices.services?.some(
                      (service) => !prices.mealServices?.some((meal) => meal.id === service.id),
                    )
                  "
                  class="mb-0 mt-3 flex list-none flex-col gap-1 p-0 text-sm text-md3-onSurfaceVariant"
                >
                  <li
                    v-for="service of prices.services.filter(
                      (item) => !prices.mealServices?.some((meal) => meal.id === item.id),
                    )"
                    :key="service.id"
                  >
                    {{ service.name }}
                    <span v-if="service.typeName"> · {{ service.typeName }}</span>
                  </li>
                </ul>
                <p
                  v-if="prices.hotelOptionSpecial"
                  class="mb-0 mt-3 flex items-start gap-2 text-sm text-md3-onSurfaceVariant"
                >
                  <v-icon
                    class="mt-0.5 shrink-0 text-md3-primary"
                    :icon="mdiInformationOutline"
                    size="16"
                  />
                  <span>{{ prices.hotelOptionSpecial }}</span>
                </p>
              </div>
              <div class="flex shrink-0 flex-col sm:items-end">
                <p class="m-0 whitespace-nowrap text-xl font-bold text-md3-primary">
                  {{ prices.totalPrice.toLocaleString('ru-RU') }} ₽
                </p>
                <p class="mb-0 mt-0.5 text-xs text-md3-onSurfaceVariant">
                  за {{ formatDays(prices.nightsCount) }}
                </p>
                <p
                  v-if="prices.dailyPrice"
                  class="mb-0 mt-1 text-xs text-md3-onSurfaceVariant"
                >
                  {{ prices.dailyPrice.toLocaleString('ru-RU') }} ₽ / сутки
                </p>
                <BtnPrimary
                  class="mt-4 w-full sm:mt-auto sm:w-auto"
                  aria-label="Оставить заявку на бронирование"
                  @click.stop="bookOffer(prices)"
                >
                  Забронировать
                </BtnPrimary>
              </div>
            </div>
        
          </article>
        </div>
        <div class="w-[800px] max-[1200px]:w-full">
          <RoomPhotoSlider
            v-if="room.RoomImageList && room.RoomImageList.length > 0"
            :alean-photos="room.RoomImageList"
            source-type="ALEAN"
            :room-id="room.id"
          />
        </div>

  
          <div class="mt-6">
            <div>
              <InfoRow label="Тип номера" :value="room.RoomTypeName" />
              <InfoRow label="Доп. место" :value="room.ExtSeatKind" />
              <InfoRow label="Кол-во осн. мест" :value="room.BaseSeatQuantity" />
              <InfoRow label="Кол-во доп. мест" :value="room.ExtSeatQuantity" />
              <InfoRow v-if="room.RoomArea" label="Площадь" :value="`${room.RoomArea} м²`" />
            </div>

            <ContentTree v-if="room.InteriorList" :list="room.InteriorList" />
          </div>
    
      </div>
    </v-expansion-panel-text>
  </v-expansion-panel>
</template>
