<script setup lang="ts">
  import {
    mdiAccountOutline,
    mdiCalendarEditOutline,
    mdiCalendarMonthOutline,
    mdiWhatsapp,
    mdiCalendarCheckOutline,
  } from '@mdi/js';
  import { storeToRefs } from 'pinia';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { parsePhone } from '~/common/lib/phoneFormater';
  import useStatistics from '~/common/lib/useStatistics';
  import { formatDays } from '~/common/lib/wordForms';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import BtnSecondary from '~/common/ui/base/BtnSecondary.vue';
  import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import TelegramIcon from '~/common/ui/icons/social/TelegramIcon.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import useBooking from '~/modules/Booking/composables/useBooking';
  import { useListingBookingStore } from '~/modules/Listing/entities/booking/model/useListingBookingStore';
  import useBonus from '~/modules/Listing/entities/listing/model/useBonus';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import useBookingCheckoutNavigation from '~/modules/Listing/features/booking-checkout-navigation/model/useBookingCheckoutNavigation';

  const authUser = useAuthUser();
  const { applyBonus } = useBonus();

  defineProps<{
    target: 'sidebar' | 'modal';
  }>();

  const { listing, aleanListing, mainListingData, listingSourceType } = useListing();
  const { beautifyDate } = useBooking();

  const listingBookingStore = useListingBookingStore();
  const { booking, ui: bookingUi } = storeToRefs(listingBookingStore);
  const bookingGuests = computed({
    get: () => ({
      adults: booking.value.adults,
      children: booking.value.children,
      childrenAges: booking.value.childrenAges,
    }),
    set: (guests) => {
      listingBookingStore.setGuests(guests);
    },
  });
  const { openListingCheckout } = useBookingCheckoutNavigation();

  const manualListingData = computed(() => {
    return listingSourceType.value === 'MANUAL' ? listing.value : null;
  });

  const manager = computed(() => {
    return mainListingData.value?.manager ?? null;
  });

  const managerTelegram = computed(() => {
    if (!manager.value || !('telegram' in manager.value)) {
      return '';
    }

    return manager.value.telegram || '';
  });

  const whatsLink = computed(() => {
    if (!manager.value) {
      return '';
    }

    const phone = manager.value.phone?.replace('+', '');
    const title = mainListingData.value.title;
    const url =
      listingSourceType.value === 'MANUAL'
        ? `https://aura-tour-abkhazia.ru/listing/${mainListingData.value.id}`
        : `https://aura-tour-abkhazia.ru/hotel/${aleanListing.value.CID}`;

    const message = `Здравствуйте! Расскажите подробнее про: ${title}. ${url}`;

    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  });

  const dates = computed(() => {
    const { checkIn, checkOut } = booking.value;
    return { checkIn, checkOut };
  });

  const isAdmin = computed(() => {
    return Boolean(authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role));
  });

  const ownerPhone = ref<string | null>(null);
  const managerPhone = ref<string | null>(null);

  watchEffect(async () => {
    ownerPhone.value = manualListingData.value?.owner?.phone
      ? await parsePhone(manualListingData.value.owner.phone)
      : null;
    managerPhone.value = manager.value?.phone ? await parsePhone(manager.value.phone) : null;
  });

  const whatsStatUpdate = () => {
    const { incrementStatistic } = useStatistics();
    incrementStatistic('whatsup', mainListingData.value?.id);
  };

  function handleDateSave(dates: { from: Date; to: Date }) {
    listingBookingStore.setDates(dates.from, dates.to);
  }
</script>

<template>
  <div>
    <!-- Owner Contact Card (Admin Only) -->
    <div
      v-if="isAdmin && manualListingData?.owner"
      class="mb-4 bg-md3-tertiaryContainer p-4 rounded-2xl text-center"
    >
      <div class="mb-4 text-md3-onTertiaryContainer">Владелец объекта</div>
      <div class="text-2xl font-semibold text-md3-onTertiaryContainer mt-4 mb-2 max-sm:text-xl">
        {{ manualListingData.owner.name }}
      </div>
      <div class="text-lg mb-2 text-md3-onTertiaryContainer">{{ ownerPhone }}</div>
      <div class="flex gap-2 justify-center flex-wrap mt-6">
        <v-btn
          class="contacts__btn"
          color="onTertiaryContainer"
          block
          variant="outlined"
          :href="`https://wa.me/${manualListingData.owner.phone?.replace('+', '')}`"
          :prepend-icon="mdiWhatsapp"
        >
          WhatsApp
        </v-btn>
        <v-btn
          color="onTertiaryContainer"
          :to="`/admin/user/${manualListingData.owner.id}`"
          block
          class="contacts__btn"
        >
          Профиль
        </v-btn>
      </div>
    </div>

    <!-- Manager Contact Card -->
    <div v-if="manager" class="bg-md3-tertiaryContainer p-4 rounded-2xl text-center">
      <v-avatar v-if="manager.avatar" size="60" color="onTertiaryContainer">
        <v-img :alt="manager.name" :src="manager.avatar" />
      </v-avatar>
      <v-avatar v-else color="onTertiaryContainer" size="60">
        {{ manager.name[0] }}
      </v-avatar>
      <div class="text-2xl font-semibold text-md3-onTertiaryContainer mt-4 mb-2 max-sm:text-xl">
        {{ manager.name }}
      </div>
      <a class="text-lg mb-4 text-md3-onTertiaryContainer">{{ managerPhone }}</a>
      <div class="mt-4 mb-4 text-md3-onTertiaryContainer">
        Номер объявления: №{{ mainListingData.id }}
      </div>
      <div class="flex gap-2 justify-center flex-wrap mt-6">
        <v-btn
          class="contacts__btn"
          variant="outlined"
          rel="noopener"
          target="_blank"
          :href="whatsLink"
          :prepend-icon="mdiWhatsapp"
          color="onTertiaryContainer"
          @click="whatsStatUpdate"
        >
          WhatsApp
        </v-btn>
        <v-btn
          v-if="managerTelegram"
          class="contacts__btn"
          variant="outlined"
          :href="`https://t.me/${managerTelegram}`"
          color="onTertiaryContainer"
          @click="whatsStatUpdate"
        >
          <template #prepend>
            <TelegramIcon />
          </template>
          Телеграмм
        </v-btn>
      </div>
      <v-btn
        v-if="manager.maxMessengerLink"
        class="mt-4"
        block
        rel="noopener"
        target="_blank"
        :href="manager.maxMessengerLink"
        color="onTertiaryContainer"
        @click="whatsStatUpdate"
      >
        <template #prepend>
          <img class="h-6" src="/icons/Max_logo.png" />
        </template>
        <div><span>Написать в</span><strong> MAX</strong></div>
      </v-btn>
    </div>

    <!-- No Manager Message -->
    <div v-else class="bg-md3-tertiaryContainer p-4 rounded-2xl text-center">
      После проверки объявления к нему будет прикреплен менеджер.
    </div>

    <!-- Booking Form -->
    <div class="mt-6">
      <!-- Date Selection -->
      <div class="booking__date">
        <v-card
          color="surfaceVariant"
          class="booking__input"
          :ripple="{ class: 'ripple-color' }"
          @click="listingBookingStore.openDatePicker()"
        >
          <span class="label">Заезд</span>
          <div class="booking__input-body">
            <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
            <span v-if="!dates.checkIn">Дата</span>
            <span v-else>{{ beautifyDate(dates.checkIn) }}</span>
          </div>
        </v-card>
        <v-card
          color="surfaceVariant"
          class="booking__input"
          :ripple="{ class: 'ripple-color' }"
          @click="listingBookingStore.openDatePicker()"
        >
          <span class="label">Выезд</span>
          <div class="booking__input-body">
            <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
            <span v-if="!dates.checkOut">Дата</span>
            <span v-else>{{ beautifyDate(dates.checkOut) }}</span>
          </div>
        </v-card>
      </div>

      <!-- Guest Selector -->
      <SetGuestSelector v-model:peaple-count="bookingGuests">
        <template #activator="{ activatorProps, describedGroup }">
          <v-card
            color="surfaceVariant"
            class="booking__input"
            :ripple="{ class: 'ripple-color' }"
            v-bind="activatorProps"
          >
            <span class="label">Кол-во гостей</span>
            <div class="booking__input-body">
              <v-icon :icon="mdiAccountOutline"></v-icon>
              <span>{{ describedGroup }}</span>
            </div>
          </v-card>
        </template>
      </SetGuestSelector>

      <!-- Date Selection Alert -->
      <p v-if="!dates.checkIn && !dates.checkOut" class="dates-alert">Выберите даты поездки</p>

      <!-- Select Dates Button -->
      <BtnPrimary
        v-if="!dates.checkIn && !dates.checkOut"
        block
        @click="listingBookingStore.openDatePicker()"
      >
        Выбрать даты
      </BtnPrimary>

      <!-- Order Information (Non-Hotel) -->
      <div v-if="manualListingData && !manualListingData.isHotelType" class="order-info">
        <!-- Daily Price -->
        <div class="price-block">
          <span class="days">За сутки</span>
          <span class="price">
            {{
              manualListingData.calculatedPrices
                ? manualListingData.calculatedPrices.dailyPrice.toLocaleString()
                : manualListingData.minPrice.toLocaleString()
            }}
            ₽
          </span>
        </div>

        <!-- Total Price -->
        <div v-if="manualListingData.calculatedPrices">
          <div class="price-block">
            <span class="days"
              >За {{ formatDays(manualListingData.calculatedPrices.nightsCount) }}</span
            >
            <div v-if="authUser && authUser.bonusPoints > 0 && applyBonus" class="price">
              <span
                >{{
                  (
                    manualListingData.calculatedPrices.totalPrice - authUser.bonusPoints
                  ).toLocaleString()
                }}
                ₽</span
              >
              <span class="price-strikethrough">
                {{ manualListingData.calculatedPrices.totalPrice.toLocaleString() }} ₽
              </span>
            </div>
            <span v-else class="price">
              {{ manualListingData.calculatedPrices.totalPrice.toLocaleString() }} ₽
            </span>
          </div>
        </div>

        <!-- Capacity Alert -->
        <v-alert
          v-if="
            (manualListingData.places ?? 0) + (manualListingData.extraPlacesCount ?? 0) <
            bookingGuests.adults + bookingGuests.childrenAges.length
          "
          type="info"
          color="primary"
          variant="tonal"
          text="Жилье недоступно для выбранного количества гостей"
          class="min-days-alert"
        ></v-alert>

        <!-- Change Dates Button (Minimum Days) -->
        <BtnSecondary
          v-if="
            manualListingData.minDaysOrder > (manualListingData.calculatedPrices?.nightsCount ?? 0)
          "
          block
          class="mt-6"
          @click="listingBookingStore.openDatePicker()"
        >
          Изменить даты
        </BtnSecondary>

        <!-- Submit Booking Button -->
        <BtnPrimary
          v-if="manualListingData.calculatedPrices"
          block
          class="mt-6"
          @click="openListingCheckout()"
          :append-icon="mdiCalendarCheckOutline"
        >
          Забронировать
        </BtnPrimary>
      </div>

      <!-- Minimum Days Alert -->
      <v-alert
        v-if="
          manualListingData &&
          !manualListingData.isHotelType &&
          manualListingData.calculatedPrices &&
          manualListingData.minDaysOrder > (manualListingData.calculatedPrices?.nightsCount ?? 0)
        "
        type="info"
        variant="tonal"
        color="primary"
        :text="`Минимальный срок аренды: ${formatDays(manualListingData.minDaysOrder)}.`"
        class="mt-4"
      ></v-alert>

      <!-- Hotel Type Change Dates -->
      <div v-if="manualListingData?.isHotelType && dates.checkIn && dates.checkOut">
        <BtnSecondary
          block
          class="mt-6"
          :prepend-icon="mdiCalendarEditOutline"
          @click="listingBookingStore.openDatePicker()"
        >
          Изменить даты
        </BtnSecondary>
      </div>
    </div>

    <!-- Date Modal -->
    <BookingSetDateModal
      v-model="bookingUi.isDatePickerOpen"
      :date-from="booking.checkIn"
      :date-to="booking.checkOut"
      @save="handleDateSave"
    />
  </div>
</template>

<style scoped>
  /* Utility classes for complex selectors that can't be easily replaced with Tailwind */
  @media screen and (max-width: 630px) {
    .contacts .name {
      @apply text-xl;
    }
  }

  /* Amount component styles using @apply for complex layouts */
  .amount {
    @apply flex justify-between items-center mb-4;
  }

  .amount__info > * {
    @apply block;
  }

  .amount__range {
    @apply flex gap-2 items-center;
  }

  /* Booking input styles for v-card components */
  .booking__input {
    width: 100%;
    border-radius: 8px;
    box-shadow: none !important;
    padding: 1px 12px 8px 12px;

    cursor: pointer;
  }

  .booking__input .label {
    font-size: 12px;
  }

  .booking__input-body {
    display: flex;
    font-size: 14px;
    gap: 8px;
  }

  /* Date selection container */
  .booking__date {
    display: flex;
    gap: 16px;
    margin-bottom: 16px;
  }

  /* Order info styles */
  .order-info {
    margin-top: 16px;
  }

  .order-info .price {
    font-weight: 500;
    color: rgb(var(--v-theme-onSurface));
  }

  .order-info .days {
    color: rgb(var(--v-theme-onSurfaceVariant));
    line-height: 24px;
  }

  .order-info .price-block {
    color: rgb(var(--v-theme-onSurfaceVariant));
    margin-bottom: 8px;
    display: flex;
    justify-content: space-between;
  }

  .price-strikethrough {
    text-decoration: line-through;
    color: rgb(var(--v-theme-onSurfaceVariant));
    margin-left: 8px;
  }

  /* Date alert styles */
  .dates-alert {
    text-align: center;
    margin-top: 16px;
    margin-bottom: 16px;
    font-size: 14px;
    color: #fe5454;
  }
</style>
