<script setup lang="ts">
  import { mdiArrowLeft, mdiBedOutline } from '@mdi/js';
  import { storeToRefs } from 'pinia';
  import GuestForm from '~/common/ui/booking/GuestForm.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import {
    useListingCheckoutStore,
    watchCheckoutInput,
  } from '~/modules/Listing/features/booking-checkout';
  import BookingItemSummaryCard from '~/modules/Listing/features/booking-checkout/ui/BookingItemSummaryCard.vue';
  import BookingTripDetailsCard from '~/modules/Listing/features/booking-checkout/ui/BookingTripDetailsCard.vue';

  const route = useRoute();
  const listingCheckoutStore = useListingCheckoutStore();
  const {
    roomId,
    listingData,
    listingError,
    bookingDates,
    peopleCount,
    dateModalOpen,
    submitPending,
    submitError,
    priceLoading,
    priceError,
    priceResult,
    submitSuccess,
    selectedRoom,
    backLink,
  } = storeToRefs(listingCheckoutStore);

  const selectedRoomPhoto = computed(() => {
    const photo = [...(selectedRoom.value?.photos ?? [])].sort((a, b) => a.index - b.index)[0];
    return photo?.urlMin || photo?.urlFull || null;
  });

  await listingCheckoutStore.initialize(route.query);
  await listingCheckoutStore.loadPrice();

  useSeoMeta({
    title: () =>
      listingData.value?.title
        ? `Бронирование — ${listingData.value.title}`
        : 'Бронирование',
    ogTitle: () =>
      listingData.value?.title
        ? `Бронирование — ${listingData.value.title}`
        : 'Бронирование',
    description: () =>
      listingData.value?.title
        ? `Бронирование ${listingData.value.title} в Аура Тур. Выберите даты и оформите заявку онлайн.`
        : 'Бронирование жилья в Аура Тур.',
    ogDescription: () =>
      listingData.value?.title
        ? `Бронирование ${listingData.value.title} в Аура Тур. Выберите даты и оформите заявку онлайн.`
        : 'Бронирование жилья в Аура Тур.',
  });

  watchCheckoutInput([bookingDates, peopleCount, roomId], () => {
    void listingCheckoutStore.syncRouteQuery().then(() => listingCheckoutStore.loadPrice());
  });

  function money(value: number) {
    return `${value.toLocaleString('ru-RU')} ₽`;
  }

  function nightsLabel(count: number) {
    const mod10 = count % 10;
    const mod100 = count % 100;
    if (mod10 === 1 && mod100 !== 11) return `${count} ночь`;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} ночи`;
    return `${count} ночей`;
  }
</script>

<template>
  <div v-if="listingError" class="checkout">
    <v-alert
      type="error"
      variant="tonal"
      rounded="lg"
      text="Не удалось загрузить данные объекта для бронирования."
    />
  </div>

  <div v-else-if="listingData" class="checkout">
    <header class="checkout__head">
      <v-btn
        class="checkout__back"
        variant="text"
        color="primary"
        :to="backLink"
        :prepend-icon="mdiArrowLeft"
      >
        Вернуться к объекту
      </v-btn>
      <h1 class="checkout__title">{{ listingData.title }}</h1>
      <p class="checkout__lead">Проверьте даты и отправьте заявку. Менеджер подтвердит бронь.</p>
    </header>

    <section v-if="submitSuccess" class="checkout-sheet checkout__done">
      <h2>Заявка отправлена</h2>
      <p>Мы передали заявку менеджеру. Он свяжется с вами, чтобы подтвердить детали.</p>
      <v-btn color="primary" variant="flat" :to="backLink">Вернуться к объекту</v-btn>
    </section>

    <div v-else class="checkout-grid">
      <div class="checkout-main">
        <section class="checkout-sheet checkout-stay">
          <BookingItemSummaryCard
            v-if="listingData.isHotelType"
            :title="selectedRoom?.name || 'Номер не выбран'"
            :address="listingData.address"
            :image-url="selectedRoomPhoto"
            :image-alt="selectedRoom?.name"
            :fallback-icon="mdiBedOutline"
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
            @submit="listingCheckoutStore.submitBooking"
          />
        </section>
      </div>

      <aside class="checkout-side">
        <section class="price-card" aria-label="Стоимость">
          <div class="price-card__body">
            <h2 class="price-card__title">Стоимость</h2>

            <div v-if="priceLoading" class="price-wait">
              <p>Считаем стоимость</p>
              <v-progress-linear indeterminate color="primary" rounded />
            </div>

            <v-alert
              v-else-if="priceError"
              type="warning"
              variant="tonal"
              density="compact"
              rounded="lg"
              :text="priceError"
            />

            <dl v-else-if="priceResult" class="quote">
              <div class="quote__row">
                <dt>{{ nightsLabel(priceResult.price.nightsCount) }}</dt>
                <dd>{{ money(priceResult.price.dailyPrice) }} за ночь</dd>
              </div>
              <div class="quote__row">
                <dt>Предоплата</dt>
                <dd>{{ money(priceResult.price.prepay) }}</dd>
              </div>
              <div class="quote__row">
                <dt>При заселении</dt>
                <dd>{{ money(priceResult.price.atCheckIn) }}</dd>
              </div>
            </dl>

            <p v-else class="price-wait">Выберите даты и гостей, чтобы увидеть стоимость.</p>
          </div>

          <div v-if="priceResult" class="price-band">
            <div class="price-band__row">
              <span>К оплате, {{ nightsLabel(priceResult.price.nightsCount) }}</span>
              <strong>{{ money(priceResult.price.totalPrice) }}</strong>
            </div>
            <div class="price-band__meta">
              <span>предоплата {{ money(priceResult.price.prepay) }}</span>
            </div>
          </div>
        </section>
      </aside>
    </div>

    <BookingSetDateModal
      v-model="dateModalOpen"
      :date-from="bookingDates.checkIn"
      :date-to="bookingDates.checkOut"
      @save="listingCheckoutStore.handleDateSave"
    />
  </div>
</template>

<style scoped lang="scss">
  .checkout {
    max-width: 1250px;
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
    border: 1px solid var(--md3-outlineVariant);
    border-radius: 16px;
    padding: 16px 16px 18px;
    background: #ffffff;
  }

  .checkout-grid {
    display: grid;
    gap: 16px;
    margin-top: 20px;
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
    border: 1px solid var(--md3-outlineVariant);
    border-radius: 16px;
    background: #ffffff;
  }

  .price-card__body {
    padding: 16px;
  }

  .price-card__title,
  .price-wait {
    margin: 0;
    color: #1b1b21;
  }

  .price-card__title {
    margin-bottom: 12px;
    font-size: 16px;
    font-weight: 600;
    line-height: 1.3;
  }

  .price-wait {
    font-size: 14px;
    line-height: 1.45;
  }

  .price-wait .v-progress-linear {
    margin-top: 10px;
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
    border-top: 1px solid var(--md3-outlineVariant);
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
    color: var(--md3-onSurfaceVariant);
  }

  .quote dd {
    font-weight: 600;
    color: #1b1b21;
    text-align: right;
  }

  .price-band {
    padding: 14px 16px 16px;
    background: var(--md3-primaryContainer);
    color: var(--md3-onPrimaryContainer);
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
      position: sticky;
      top: 16px;
    }
  }
</style>
