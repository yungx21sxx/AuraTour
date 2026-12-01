<script setup lang="ts">
      import { storeToRefs } from 'pinia';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { parsePhone } from '~/common/lib/phoneFormater';
  import useStatistics from '~/common/lib/useStatistics';
  import { formatDays } from '#shared/utils/wordForms';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import BtnSecondary from '~/common/ui/base/BtnSecondary.vue';
  import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue';
  import TelegramIcon from '~/common/ui/icons/social/TelegramIcon.vue';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import useBooking from '~/modules/Booking/composables/useBooking';
  import { useListingBookingStore } from '~/modules/Listing/entities/booking/model/useListingBookingStore';
  import useBookingCheckoutNavigation from '~/modules/Listing/features/booking-checkout-navigation/model/useBookingCheckoutNavigation';
  import { useListingPageContext } from '~/modules/Listing/features/listing-session';

  const authUser = useAuthUser();
  const { document, quote, openDatePicker, datePickerOpen } = useListingPageContext();
  const listing = computed(() =>
    document.value?.source === 'MANUAL' ? document.value.listing : null,
  );
  const aleanListing = computed(() =>
    document.value?.source === 'ALEAN' ? document.value.listing : null,
  );
  const mainListingData = computed(() => document.value?.listing ?? null);
  const listingSourceType = computed(() => document.value?.source ?? 'MANUAL');
  const manualQuote = computed(() => (quote.value?.source === 'MANUAL' ? quote.value : null));
  const { beautifyDate } = useBooking();

  const listingBookingStore = useListingBookingStore();
  const { booking } = storeToRefs(listingBookingStore);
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
    if (!manager.value || !mainListingData.value) {
      return '';
    }

    const phone = manager.value.phone?.replace('+', '');
    const title = mainListingData.value.title;
    const url =
      listingSourceType.value === 'MANUAL'
        ? `https://aura-tour-abkhazia.ru/listing/${mainListingData.value.id}`
        : `https://aura-tour-abkhazia.ru/hotel/${aleanListing.value?.CID ?? ''}`;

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
    const listingId = mainListingData.value?.id;
    if (!listingId) {
      return;
    }

    const { incrementStatistic } = useStatistics();
    incrementStatistic('whatsup', listingId);
  };

  function handleDateSave(dates: { from: Date; to: Date }) {
    listingBookingStore.setDates(dates.from, dates.to);
  }
</script>

<template>
  <div>
    <div
      v-if="isAdmin && manualListingData?.owner"
      class="mb-4 rounded-2xl bg-neutral-100 p-4 text-center text-secondary-900"
    >
      <p class="m-0">Владелец объекта</p>
      <p class="m-0 mb-2 mt-4 text-2xl font-semibold max-sm:text-xl">
        {{ manualListingData.owner.name }}
      </p>
      <p class="m-0 mb-2 text-lg">{{ ownerPhone }}</p>
      <div class="mt-6 flex flex-col gap-2">
        <UButton
          block
          color="tertiary"
          variant="outline"
          :href="`https://wa.me/${manualListingData?.owner?.phone?.replace('+', '') ?? ''}`"
        >
          <UIcon name="i-lucide-message-circle" class="size-5" />
          WhatsApp
        </UButton>
        <UButton block color="tertiary" :to="`/admin/user/${manualListingData?.owner?.id ?? ''}`">
          Профиль
        </UButton>
      </div>
    </div>

    <div v-if="manager" class="rounded-2xl bg-tertiary-700 p-4 text-center text-white">
      <UAvatar
        v-if="manager.avatar"
        class="mx-auto size-[60px]"
        :src="manager.avatar"
        :alt="manager.name"
      />
      <UAvatar
        v-else
        class="mx-auto size-[60px] bg-white text-tertiary-700"
        :alt="manager.name"
        :text="manager.name[0]"
      />
      <p class="m-0 mb-2 mt-4 text-2xl font-semibold max-sm:text-xl">{{ manager.name }}</p>
      <a
        v-if="managerPhone"
        class="mb-4 block text-lg text-white no-underline"
        :href="`tel:${manager.phone}`"
      >
        {{ managerPhone }}
      </a>
      <p class="m-0 mb-4 mt-4">Номер объявления: №{{ mainListingData?.id }}</p>
      <div class="mt-6 flex flex-wrap justify-center gap-2">
        <UButton
          color="neutral"
          variant="outline"
          class="text-white ring-white/70 hover:bg-white/10"
          rel="noopener"
          target="_blank"
          :href="whatsLink"
          @click="whatsStatUpdate"
        >
          <UIcon name="i-lucide-message-circle" class="size-5" />
          WhatsApp
        </UButton>
        <UButton
          v-if="managerTelegram"
          color="neutral"
          variant="outline"
          class="text-white ring-white/70 hover:bg-white/10"
          :href="`https://t.me/${managerTelegram}`"
          @click="whatsStatUpdate"
        >
          <TelegramIcon />
          Телеграмм
        </UButton>
      </div>
      <UButton
        v-if="manager?.maxMessengerLink"
        block
        class="mt-4 bg-white text-tertiary-700 hover:bg-tertiary-50"
        color="neutral"
        rel="noopener"
        target="_blank"
        :href="manager?.maxMessengerLink ?? undefined"
        @click="whatsStatUpdate"
      >
        <img class="h-6" src="/icons/Max_logo.png" alt="" />
        <span>Написать в <strong>MAX</strong></span>
      </UButton>
    </div>

    <div v-else class="rounded-2xl bg-neutral-100 p-4 text-center text-secondary-900">
      После проверки объявления к нему будет прикреплен менеджер.
    </div>

    <div class="mt-6">
      <div class="mb-4 flex gap-4">
        <button
          type="button"
          class="w-full cursor-pointer rounded-lg bg-neutral-100 px-3 pb-2 pt-px text-left"
          @click="openDatePicker()"
        >
          <span class="text-xs text-secondary-500">Заезд</span>
          <span class="flex items-center gap-2 text-sm">
            <UIcon name="i-lucide-calendar" class="size-4" />
            {{ dates.checkIn ? beautifyDate(dates.checkIn) : 'Дата' }}
          </span>
        </button>
        <button
          type="button"
          class="w-full cursor-pointer rounded-lg bg-neutral-100 px-3 pb-2 pt-px text-left"
          @click="openDatePicker()"
        >
          <span class="text-xs text-secondary-500">Выезд</span>
          <span class="flex items-center gap-2 text-sm">
            <UIcon name="i-lucide-calendar" class="size-4" />
            {{ dates.checkOut ? beautifyDate(dates.checkOut) : 'Дата' }}
          </span>
        </button>
      </div>

      <SetGuestSelector v-model:peaple-count="bookingGuests">
        <template #activator="{ activatorProps, describedGroup }">
          <button
            type="button"
            class="w-full cursor-pointer rounded-lg bg-neutral-100 px-3 pb-2 pt-px text-left"
            v-bind="activatorProps"
          >
            <span class="text-xs text-secondary-500">Кол-во гостей</span>
            <span class="flex items-center gap-2 text-sm">
              <UIcon name="i-lucide-user" class="size-4" />
              {{ describedGroup }}
            </span>
          </button>
        </template>
      </SetGuestSelector>

      <p v-if="!dates.checkIn && !dates.checkOut" class="my-4 text-center text-sm text-error-600">
        Выберите даты поездки
      </p>

      <BtnPrimary v-if="!dates.checkIn && !dates.checkOut" block @click="openDatePicker()">
        Выбрать даты
      </BtnPrimary>

      <div v-if="manualListingData && !manualListingData.isHotelType" class="mt-4">
        <div class="mb-2 flex items-center justify-between text-secondary-500">
          <span class="leading-6">За сутки</span>
          <span class="font-medium text-secondary-900">
            {{
              manualQuote?.calculatedPrices
                ? manualQuote.calculatedPrices.dailyPrice.toLocaleString()
                : manualListingData.minPrice.toLocaleString()
            }}
            ₽
          </span>
        </div>
        <div
          v-if="manualQuote?.calculatedPrices"
          class="mb-2 flex items-center justify-between text-secondary-500"
        >
          <span class="leading-6">За {{ formatDays(manualQuote.calculatedPrices.nightsCount) }}</span>
          <span class="font-medium text-secondary-900">
            {{ manualQuote.calculatedPrices.totalPrice.toLocaleString() }} ₽
          </span>
        </div>

        <UAlert
          v-if="manualQuote?.unavailable"
          class="mt-4"
          color="primary"
          variant="subtle"
          description="Жилье недоступно для выбранного количества гостей"
        />

        <BtnSecondary
          v-if="manualListingData.minDaysOrder > (manualQuote?.calculatedPrices?.nightsCount ?? 0)"
          block
          class="mt-6"
          @click="openDatePicker()"
        >
          Изменить даты
        </BtnSecondary>

        <BtnPrimary
          v-if="manualQuote?.calculatedPrices"
          block
          class="mt-6"
          @click="openListingCheckout()"
        >
          Забронировать
          <UIcon name="i-lucide-calendar-check" class="size-5" />
        </BtnPrimary>
      </div>

      <UAlert
        v-if="
          manualListingData &&
          !manualListingData.isHotelType &&
          manualQuote?.calculatedPrices &&
          manualListingData.minDaysOrder > manualQuote.calculatedPrices.nightsCount
        "
        class="mt-4"
        color="primary"
        variant="subtle"
        :description="`Минимальный срок аренды: ${formatDays(manualListingData.minDaysOrder)}.`"
      />

      <BtnSecondary
        v-if="manualListingData?.isHotelType && dates.checkIn && dates.checkOut"
        block
        class="mt-6"
        @click="openDatePicker()"
      >
        <UIcon name="i-lucide-calendar-cog" class="size-5" />
        Изменить даты
      </BtnSecondary>
    </div>

    <BookingSetDateModal
      v-model="datePickerOpen"
      :date-from="booking.checkIn"
      :date-to="booking.checkOut"
      @save="handleDateSave"
    />
  </div>
</template>
