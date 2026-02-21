<script setup lang="ts">
  import useBooking from '~/modules/Booking/composables/useBooking';
  import useListingBooking from '~/modules/Listing/composables/useListingBooking';
  import useListing from '~/modules/Listing/composables/useListing';
  import SetGuestSelector from '~/modules/Common/Booking/SetGuestSelector.vue';
  import { formatDays } from '~/utils/utils';
  import {
    mdiCalendarMonthOutline,
    mdiAccountOutline,
    mdiMinus,
    mdiPlus,
    mdiWhatsapp,
    mdiCalendarEditOutline,
    mdiCashCheck,
    mdiInformationVariant,
  } from '@mdi/js';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';
  import { parsePhone } from '~/modules/Common/Utils/phone.utils';
  import BtnSecondary from '~/modules/Common/UI/BtnSecondary.vue';
  import useBonus from '~/modules/Listing/composables/useBonus';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';
  import TelegramIcon from '~/modules/Listing/icons/TelegramIcon.vue';
  import { BONUS_CACHE_BACK_PERCENT } from '../../constans';
  import useStatistics from '~/modules/Common/useStatistics';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import { useBookingQueryUtils } from '~/modules/Booking';

  const authUser = useAuthUser();
  const { applyBonus } = useBonus();

  const { target } = defineProps<{
    target: 'sidebar' | 'modal';
  }>();

  const { mainListingData, listingSourceType } = useListing();
  const { beautifyDate } = useBooking();

  const { peopleCount, openSetDateModal, dateModal, listingBookingConfirmModal, describeGroup } =
    useListingBooking();

  const whatsLink = computed(() => {
    if (!mainListingData.value.manager) return '';

    const phone = mainListingData.value.manager.phone?.replace('+', '');
    const title = mainListingData.value.title;
    const url =
      listingSourceType.value === 'MANUAL'
        ? `https://aura-tour-abkhazia.ru/listing/${mainListingData.value.id}`
        : `https://aura-tour-abkhazia.ru/hotel/${mainListingData.value.CID}`;

    const message = `Здравствуйте! Расскажите подробнее про: ${title}. ${url}`;

    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  });

  const route = useRoute();

  const guestSetMenuIsOpen = ref(false);

  const dates = computed(() => {
    const { checkIn, checkOut } = dateModal.value;
    return { checkIn, checkOut };
  });

  const isAdmin = computed(() => {
    return authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role);
  });

  const ownerPhone = mainListingData.value?.owner?.phone
    ? await parsePhone(mainListingData.value.owner.phone)
    : null;

  const managerPhone = await parsePhone(mainListingData.value?.manager?.phone);

  const whatsStatUpdate = () => {
    const { incrementStatistic } = useStatistics();
    incrementStatistic('whatsup', mainListingData.value?.id).then(() => console.log('whatsup'));
  };

  function handleDateSave(dates: { from: Date; to: Date }) {
    dateModal.value.checkIn = dates.from;
    dateModal.value.checkOut = dates.to;
  }
</script>

<template>
  <div>
    <!-- Owner Contact Card (Admin Only) -->
    <div
      v-if="isAdmin && mainListingData.owner"
      class="mb-4 bg-md3-tertiaryContainer p-4 rounded-2xl text-center"
    >
      <div class="mb-4 text-md3-onTertiaryContainer">Владелец объекта</div>
      <div class="text-2xl font-semibold text-md3-onTertiaryContainer mt-4 mb-2 max-sm:text-xl">
        {{ mainListingData.owner.name }}
      </div>
      <div class="text-lg mb-2 text-md3-onTertiaryContainer">{{ ownerPhone }}</div>
      <div class="flex gap-2 justify-center flex-wrap mt-6">
        <v-btn
          class="contacts__btn"
          color="onTertiaryContainer"
          block
          variant="outlined"
          :href="`https://wa.me/${mainListingData.owner.phone?.replace('+', '')}`"
          :prepend-icon="mdiWhatsapp"
        >
          WhatsApp
        </v-btn>
        <v-btn
          color="onTertiaryContainer"
          :to="`/admin/user/${mainListingData.owner.id}`"
          block
          class="contacts__btn"
        >
          Профиль
        </v-btn>
      </div>
    </div>

    <!-- Manager Contact Card -->
    <div
      v-if="mainListingData.manager"
      class="bg-md3-tertiaryContainer p-4 rounded-2xl text-center"
    >
      <v-avatar v-if="mainListingData.manager.avatar" size="60" color="onTertiaryContainer">
        <v-img :alt="mainListingData.manager.name" :src="mainListingData.manager.avatar" />
      </v-avatar>
      <v-avatar v-else color="onTertiaryContainer" size="60">
        {{ mainListingData.manager.name[0] }}
      </v-avatar>
      <div class="text-2xl font-semibold text-md3-onTertiaryContainer mt-4 mb-2 max-sm:text-xl">
        {{ mainListingData.manager.name }}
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
          v-if="mainListingData.manager.telegram"
          class="contacts__btn"
          variant="outlined"
          :href="`https://t.me/${mainListingData.manager.telegram}`"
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
        v-if="mainListingData.manager.maxMessengerLink"
        class="mt-4"
        block
        rel="noopener"
        target="_blank"
        :href="mainListingData.manager.maxMessengerLink"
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
          @click="openSetDateModal"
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
          @click="openSetDateModal"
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
      <SetGuestSelector v-model:peaple-count="peopleCount" variant="listing" />

      <!-- Date Selection Alert -->
      <p v-if="!dates.checkIn && !dates.checkOut" class="dates-alert">Выберите даты поездки</p>

      <!-- Select Dates Button -->
      <BtnPrimary v-if="!dates.checkIn && !dates.checkOut" block @click="openSetDateModal">
        Выбрать даты
      </BtnPrimary>

      <!-- Order Information (Non-Hotel) -->
      <div v-if="!mainListingData.isHotelType" class="order-info">
        <!-- Daily Price -->
        <div class="price-block">
          <span class="days">За сутки</span>
          <span class="price">
            {{
              mainListingData.calculatedPrices
                ? mainListingData.calculatedPrices.dailyPrice.toLocaleString()
                : mainListingData.minPrice.toLocaleString()
            }}
            ₽
          </span>
        </div>

        <!-- Total Price -->
        <div v-if="mainListingData.calculatedPrices">
          <div class="price-block">
            <span class="days"
              >За {{ formatDays(mainListingData.calculatedPrices.nightsCount) }}</span
            >
            <div v-if="authUser && authUser.bonusPoints > 0 && applyBonus" class="price">
              <span
                >{{
                  (
                    mainListingData.calculatedPrices.totalPrice - authUser.bonusPoints
                  ).toLocaleString()
                }}
                ₽</span
              >
              <span class="price-strikethrough">
                {{ mainListingData.calculatedPrices.totalPrice.toLocaleString() }} ₽
              </span>
            </div>
            <span v-else class="price">
              {{ mainListingData.calculatedPrices.totalPrice.toLocaleString() }} ₽
            </span>
          </div>
        </div>

        <!-- Capacity Alert -->
        <v-alert
          v-if="
            !mainListingData.isHotelType &&
            mainListingData.places + (mainListingData.extraPlacesCount ?? 0) <
              peopleCount.adults + peopleCount.childrenAges.length
          "
          type="info"
          color="primary"
          variant="tonal"
          text="Жилье недоступно для выбранного количества гостей"
          class="min-days-alert"
        ></v-alert>

        <!-- Change Dates Button (Minimum Days) -->
        <BtnSecondary
          v-if="mainListingData.minDaysOrder > mainListingData.calculatedPrices?.nightsCount"
          block
          class="mt-6"
          @click="openSetDateModal"
        >
          Изменить даты
        </BtnSecondary>

        <!-- Submit Booking Button -->
        <BtnPrimary
          v-if="mainListingData.calculatedPrices"
          block
          class="mt-6"
          @click="listingBookingConfirmModal = true"
        >
          Оставить заявку
        </BtnPrimary>
      </div>

      <!-- Minimum Days Alert -->
      <v-alert
        v-if="mainListingData.minDaysOrder > mainListingData?.calculatedPrices?.nightsCount"
        type="info"
        variant="tonal"
        color="primary"
        :text="`Минимальный срок аренды: ${formatDays(mainListingData.minDaysOrder)}.`"
        class="mt-4"
      ></v-alert>

      <!-- Hotel Type Change Dates -->
      <div v-if="mainListingData.isHotelType && dates.checkIn && dates.checkOut">
        <BtnSecondary
          block
          class="mt-6"
          :prepend-icon="mdiCalendarEditOutline"
          @click="openSetDateModal"
        >
          Изменить даты
        </BtnSecondary>
      </div>
    </div>

    <!-- Date Modal -->
    <BookingSetDateModal
      v-model="dateModal.isOpen"
      :date-from="dateModal.checkIn"
      :date-to="dateModal.checkOut"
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
