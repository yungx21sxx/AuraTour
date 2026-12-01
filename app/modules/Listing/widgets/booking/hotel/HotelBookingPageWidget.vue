<script setup lang="ts">
      import { storeToRefs } from 'pinia';
  import GuestForm from '~/common/ui/booking/GuestForm.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import {
    useHotelCheckoutStore,
    watchCheckoutInput,
  } from '~/modules/Listing/features/booking-checkout';
  import BookingItemSummaryCard from '~/modules/Listing/features/booking-checkout/ui/BookingItemSummaryCard.vue';
  import BookingTripDetailsCard from '~/modules/Listing/features/booking-checkout/ui/BookingTripDetailsCard.vue';

  const route = useRoute();
  const hotelCheckoutStore = useHotelCheckoutStore();
  const {
    hotelData,
    hotelError,
    bookingDates,
    peopleCount,
    dateModalOpen,
    offersLoading,
    offersError,
    calculation,
    selectedOfferKey,
    submitPending,
    submitError,
    submitSuccess,
    selectedRoom,
    selectedOffer,
    selectedRoomPhoto,
    backLink,
  } = storeToRefs(hotelCheckoutStore);

  await hotelCheckoutStore.initialize(route.query);
  await hotelCheckoutStore.loadOffers();

  useSeoMeta({
    title: () =>
      hotelData.value?.HotelName
        ? `Бронирование — ${hotelData.value.HotelName}`
        : 'Бронирование',
    ogTitle: () =>
      hotelData.value?.HotelName
        ? `Бронирование — ${hotelData.value.HotelName}`
        : 'Бронирование',
    description: () =>
      hotelData.value?.HotelName
        ? `Бронирование ${hotelData.value.HotelName} в Аура Тур. Выберите даты, номер и оформите заявку онлайн.`
        : 'Бронирование отеля в Аура Тур.',
    ogDescription: () =>
      hotelData.value?.HotelName
        ? `Бронирование ${hotelData.value.HotelName} в Аура Тур. Выберите даты, номер и оформите заявку онлайн.`
        : 'Бронирование отеля в Аура Тур.',
  });

  watchCheckoutInput([bookingDates, peopleCount], () => {
    void hotelCheckoutStore.loadOffers().then(() => hotelCheckoutStore.syncRouteQuery());
  });

  watch(selectedOfferKey, (offerKey, previousOfferKey) => {
    if (!offerKey || offerKey === previousOfferKey) {
      return;
    }

    const offer = calculation.value?.offers.find((item) => item.offerKey === offerKey);
    if (offer) {
      hotelCheckoutStore.rememberOffer(offer.packetId, offer.roomPlacingId);
    }

    void hotelCheckoutStore.syncRouteQuery();
  });

  function money(value: number) {
    return `${value.toLocaleString('ru-RU')} ₽`;
  }

  const offerRadioItems = computed(() =>
    (calculation.value?.offers ?? []).map((offer) => ({
      label: `${money(offer.totalPrice)} · ${nightsLabel(offer.nightsCount)} · ${offer.packetName}`,
      value: offer.offerKey,
    })),
  );

  function nightsLabel(count: number) {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return `${count} ночь`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} ночи`;
    return `${count} ночей`;
  }
</script>

<template>
  <div v-if="hotelError" class="checkout">
    <UAlert color="error" variant="subtle" description="Не удалось загрузить данные отеля для бронирования." />
  </div>

  <div v-else-if="hotelData" class="checkout">
    <header class="checkout__head">
      <UButton class="checkout__back" variant="ghost" color="primary" :to="backLink">
        <template #leading>
          <UIcon name="i-lucide-arrow-left" class="size-5" />
        </template>
        Вернуться к отелю
      </UButton>
      <h1 class="checkout__title">{{ hotelData.HotelName }}</h1>
      <p class="checkout__lead">Проверьте даты и отправьте заявку. Менеджер подтвердит бронь.</p>
    </header>

    <section v-if="submitSuccess" class="checkout-sheet checkout__done">
      <h2>Заявка отправлена</h2>
      <p>Запрос ушёл по выбранному тарифу. Менеджер свяжется с вами, чтобы подтвердить бронь.</p>
      <UButton color="primary" :to="backLink">Вернуться к отелю</UButton>
    </section>

    <div v-else class="checkout-grid">
      <div class="checkout-main">
        <section class="checkout-sheet checkout-stay">
          <BookingItemSummaryCard
            :title="
              selectedRoom?.RoomCategoryName || selectedRoom?.RoomCategoryShortName || 'Номер'
            "
            :address="hotelData.address"
            :image-url="selectedRoomPhoto"
            fallback-icon="i-lucide-bed"
          />
          <BookingTripDetailsCard
            :booking-dates="bookingDates"
            :people-count="peopleCount"
            @open-date-modal="dateModalOpen = true"
            @update:people-count="peopleCount = $event"
          />
        </section>

        <section class="checkout-sheet">
          <GuestForm
            :pending="submitPending"
            :submit-error="submitError"
            :people-count="peopleCount"
            :is-alean="true"
            @submit="hotelCheckoutStore.submitBooking"
          />
        </section>
      </div>

      <aside class="checkout-side">
        <section class="price-card" aria-label="Стоимость">
          <div class="price-card__body">
            <h2 class="price-card__title">Стоимость</h2>

            <div v-if="offersLoading" class="price-wait">
              <p>Считаем варианты</p>
              <div class="h-1 w-full animate-pulse rounded bg-primary-200" role="progressbar" />
            </div>

            <UAlert v-else-if="offersError" color="warning" variant="subtle" :description="offersError" />

            <URadioGroup
              v-else-if="calculation?.offers.length"
              :model-value="selectedOfferKey ?? undefined"
              @update:model-value="selectedOfferKey = $event == null ? null : String($event)"
              class="offers"
              color="primary"
              :items="offerRadioItems"
              value-key="value"
              label-key="label"
            />

            <p v-else-if="calculation && calculation.offers.length === 0" class="price-note">
              На эти даты и состав гостей вариантов нет. Измените даты или число гостей.
            </p>

            <p v-else class="price-wait">Выберите даты и гостей, чтобы увидеть варианты.</p>
          </div>

          <div v-if="selectedOffer" class="price-band">
            <div class="price-band__row">
              <span>К оплате, {{ nightsLabel(selectedOffer.nightsCount) }}</span>
              <strong>{{ money(selectedOffer.totalPrice) }}</strong>
            </div>
            <div class="price-band__meta">
              <span>{{ money(selectedOffer.dailyPrice) }} за ночь</span>
            </div>
          </div>
        </section>
      </aside>
    </div>

    <BookingSetDateModal
      v-model="dateModalOpen"
      :date-from="bookingDates.checkIn"
      :date-to="bookingDates.checkOut"
      @save="hotelCheckoutStore.handleDateSave"
    />
  </div>
</template>

<style scoped lang="scss">
  .checkout {
    max-width: 1300px;
    margin: 0 auto;
    padding: 20px 16px 64px;
  }

  .checkout__back {
    margin: 0 0 12px -8px;
  }

  .checkout__title {
    margin: 0;
    font-size: 28px;
    font-weight: 600;
    line-height: 1.15;
    letter-spacing: -0.03em;
    color: #1b1b21;
  }

  .checkout__lead,
  .checkout__done p {
    margin: 8px 0 0;
    max-width: 62ch;
    font-size: 15px;
    line-height: 1.5;
    color: #1b1b21;
  }

  .checkout-sheet {
    border: 1px solid var(--neutral-300);
    border-radius: 16px;
    padding: 16px 16px 18px;
    background: #ffffff;
  }

  .checkout-grid {
    display: grid;
    gap: 16px;
    margin-top: 20px;
  }

  .checkout-side {
    order: -1;
  }

  .checkout-main,
  .checkout-stay {
    display: flex;
    flex-direction: column;
    gap: 16px;
    min-width: 0;
  }

  .checkout__done {
    margin-top: 20px;
  }

  .checkout__done h2 {
    margin: 0;
    font-size: 22px;
    font-weight: 600;
    line-height: 1.3;
    color: #1b1b21;
  }

  .checkout__done p {
    margin-bottom: 16px;
  }

  .price-card {
    overflow: hidden;
    border: 1px solid var(--neutral-300);
    border-radius: 16px;
    background: #ffffff;
  }

  .price-card__body {
    padding: 16px;
  }

  .price-card__title,
  .price-wait,
  .price-note {
    margin: 0;
    color: #1b1b21;
  }

  .price-card__title {
    margin-bottom: 12px;
    font-size: 16px;
    font-weight: 600;
    line-height: 1.3;
  }

  .price-wait,
  .price-note {
    font-size: 14px;
    line-height: 1.45;
  }

  .price-note {
    padding: 10px 12px;
    border-radius: 12px;
    background: var(--neutral-50);
  }

  .offers {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .offer {
    display: flex;
    align-items: flex-start;
    gap: 4px;
    padding: 10px 12px 12px 8px;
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

  .offer__body {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
    padding-top: 6px;
  }

  .offer__top {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
  }

  .offer__price {
    font-size: 18px;
    font-weight: 600;
    line-height: 1.3;
    color: #1b1b21;
  }

  .offer__nights,
  .offer__meta {
    font-size: 13px;
    line-height: 1.4;
    color: var(--secondary-500);
  }

  .offer__placing {
    font-size: 14px;
    line-height: 1.4;
    color: #1b1b21;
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

  @media (min-width: 960px) {
    .checkout {
      padding: 28px 24px 72px;
    }

    .checkout__title {
      font-size: 34px;
    }

    .checkout-grid {
      grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
      align-items: start;
      gap: 20px;
    }

    .checkout-side {
      order: 0;
      position: sticky;
      top: 16px;
    }
  }
</style>
