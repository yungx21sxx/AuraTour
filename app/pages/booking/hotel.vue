<script setup lang="ts">
  import type { AleanHotelDescription } from '#shared/types/response/alean.response';
  import {
    mdiArrowLeft,
    mdiBedOutline,
    mdiCalendarMonthOutline,
    mdiCheckCircleOutline,
  } from '@mdi/js';
  import { useBookingQueryUtils } from '~/modules/Booking';
  import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue';
  import SetGuestSelector from '~/modules/Common/Booking/SetGuestSelector.vue';
  import GuestForm from '~/modules/Listing/components/ListingBooking/GuestForm.vue';

  interface BookingGuest {
    name: string;
    surname: string;
  }

  interface BookingFormData {
    userName: string;
    userSurname: string;
    userPhone: string;
    userEmail: string;
    comment: string;
    transfer: boolean;
    transferComment: string;
    guests: BookingGuest[];
  }

  interface HotelBookingOffer {
    offerKey: string;
    totalPrice: number;
    dailyPrice: number;
    nightsCount: number;
    packetName: string;
    placingName: string;
    packetId: string;
    roomPlacingId: string;
  }

  interface HotelBookingCalculationResponse {
    listingId: number;
    cid: string;
    hotelTitle: string;
    roomId: number;
    roomName: string | null;
    offers: HotelBookingOffer[];
  }

  interface RequestErrorPayload {
    message?: string;
  }

  interface RequestErrorLike {
    data?: RequestErrorPayload;
    statusMessage?: string;
  }

  const route = useRoute();
  const router = useRouter();
  const requestFetch = useRequestFetch();
  const { beautifyDate, formatBookingQueryForUrl } = useBookingQueryUtils();

  function parsePositiveNumber(value: unknown) {
    const parsedValue = Number(value);
    return Number.isInteger(parsedValue) && parsedValue > 0 ? parsedValue : null;
  }

  const cid = String(route.query.cid || '').trim();
  const roomId = ref<number | null>(parsePositiveNumber(route.query.roomId));

  if (!cid) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан отель для бронирования',
    });
  }

  if (!roomId.value) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан номер отеля для бронирования',
    });
  }

  const adults = Number(route.query.adults || 2);
  const rawChildrenAges = Array.isArray(route.query.childrenAges)
    ? route.query.childrenAges
    : route.query.childrenAges
      ? [route.query.childrenAges]
      : [];
  const childrenAges = rawChildrenAges
    .map((age) => Number(age))
    .filter((age) => !Number.isNaN(age));

  const bookingDates = ref<{
    checkIn: Date | null;
    checkOut: Date | null;
  }>({
    checkIn: route.query.checkIn ? new Date(String(route.query.checkIn)) : null,
    checkOut: route.query.checkOut ? new Date(String(route.query.checkOut)) : null,
  });

  const peopleCount = ref({
    adults: Number.isNaN(adults) || adults <= 0 ? 2 : adults,
    children: childrenAges.length,
    childrenAges,
  });

  const dateModalOpen = ref(false);
  const offersLoading = ref(false);
  const offersError = ref('');
  const calculation = ref<HotelBookingCalculationResponse | null>(null);
  const selectedOfferKey = ref<string | null>(null);
  const submitPending = ref(false);
  const submitError = ref(false);
  const submitSuccess = ref(false);

  const { data: hotelData, error: hotelError } = await useAsyncData(`booking-hotel-${cid}`, () =>
    requestFetch<AleanHotelDescription>(`/api/alean/hotel/${cid}`),
  );

  const selectedRoom = computed(() => {
    if (!hotelData.value || !roomId.value) {
      return null;
    }

    return hotelData.value.RoomCategoryList.find((room) => room.id === roomId.value) || null;
  });

  const selectedOffer = computed(() => {
    if (!calculation.value || !selectedOfferKey.value) {
      return null;
    }

    return (
      calculation.value.offers.find((offer) => offer.offerKey === selectedOfferKey.value) || null
    );
  });

  const selectedRoomPhoto = computed(() => {
    return selectedRoom.value?.RoomImageList?.[0]?.Url || null;
  });

  const backLink = computed(() => {
    return {
      path: `/hotel/${cid}`,
      query: formatBookingQueryForUrl(
        bookingDates.value.checkIn,
        bookingDates.value.checkOut,
        peopleCount.value.adults,
        peopleCount.value.children,
        peopleCount.value.childrenAges,
      ),
    };
  });

  async function syncRouteQuery() {
    await router.replace({
      path: '/booking/hotel',
      query: {
        cid,
        roomId: String(roomId.value),
        ...formatBookingQueryForUrl(
          bookingDates.value.checkIn,
          bookingDates.value.checkOut,
          peopleCount.value.adults,
          peopleCount.value.children,
          peopleCount.value.childrenAges,
        ),
      },
    });
  }

  function handleDateSave(dates: { from: Date; to: Date }) {
    bookingDates.value.checkIn = dates.from;
    bookingDates.value.checkOut = dates.to;
  }

  async function loadOffers() {
    if (!bookingDates.value.checkIn || !bookingDates.value.checkOut || !roomId.value) {
      calculation.value = null;
      offersError.value = '';
      selectedOfferKey.value = null;
      return;
    }

    try {
      offersLoading.value = true;
      offersError.value = '';
      calculation.value = await $fetch<HotelBookingCalculationResponse>(
        '/api/booking/hotel/calculate',
        {
          method: 'POST',
          body: {
            cid,
            roomId: roomId.value,
            checkIn: bookingDates.value.checkIn.toISOString().slice(0, 10),
            checkOut: bookingDates.value.checkOut.toISOString().slice(0, 10),
            adults: peopleCount.value.adults,
            childrenAges: peopleCount.value.childrenAges,
          },
        },
      );

      selectedOfferKey.value = calculation.value.offers[0]?.offerKey || null;
    } catch (error: unknown) {
      const requestError = error as RequestErrorLike;
      calculation.value = null;
      selectedOfferKey.value = null;
      offersError.value =
        requestError.data?.message ||
        requestError.statusMessage ||
        'Не удалось получить актуальные тарифы.';
    } finally {
      offersLoading.value = false;
    }
  }

  async function handleSubmit(formData: BookingFormData) {
    if (
      !bookingDates.value.checkIn ||
      !bookingDates.value.checkOut ||
      !selectedOfferKey.value ||
      !roomId.value
    ) {
      return;
    }

    try {
      submitPending.value = true;
      submitError.value = false;

      await $fetch('/api/booking/hotel/checkout', {
        method: 'POST',
        body: {
          cid,
          roomId: roomId.value,
          offerKey: selectedOfferKey.value,
          checkIn: bookingDates.value.checkIn.toISOString().slice(0, 10),
          checkOut: bookingDates.value.checkOut.toISOString().slice(0, 10),
          adults: peopleCount.value.adults,
          childrenAges: peopleCount.value.childrenAges,
          ...formData,
        },
      });

      submitSuccess.value = true;
    } catch (error) {
      console.error('Ошибка при создании бронирования отеля:', error);
      submitError.value = true;
    } finally {
      submitPending.value = false;
    }
  }

  watch(
    [bookingDates, peopleCount],
    async () => {
      await syncRouteQuery();
      await loadOffers();
    },
    { deep: true, immediate: true },
  );
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-6 md:px-6">
    <v-alert
      v-if="hotelError"
      type="error"
      variant="tonal"
      rounded="xl"
      text="Не удалось загрузить данные отеля для бронирования."
    />

    <template v-else-if="hotelData">
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="text-sm text-slate-500">Страница бронирования отеля</div>
          <h1 class="mt-1 text-3xl font-semibold text-slate-900">{{ hotelData.HotelName }}</h1>
        </div>

        <v-btn :prepend-icon="mdiArrowLeft" variant="outlined" rounded="xl" :to="backLink">
          Вернуться к отелю
        </v-btn>
      </div>

      <div v-if="submitSuccess" class="mx-auto max-w-2xl">
        <v-sheet rounded="xl" border class="px-6 py-8 text-center">
          <div class="text-2xl font-semibold text-slate-900">Заявка успешно отправлена</div>
          <p class="mt-3 text-slate-500">
            Мы отправили запрос по актуальному тарифу. Менеджер свяжется с вами для подтверждения.
          </p>
          <div class="mt-6 flex justify-center">
            <v-btn color="primary" rounded="xl" :to="backLink">Вернуться к отелю</v-btn>
          </div>
        </v-sheet>
      </div>

      <div v-else class="grid gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        <section class="space-y-6">
          <v-card class="rounded-3xl border border-slate-200 shadow-sm" elevation="0">
            <v-card-text class="p-5">
              <div class="flex items-start gap-4">
                <div
                  v-if="selectedRoomPhoto"
                  class="h-24 w-32 shrink-0 overflow-hidden rounded-2xl bg-slate-100"
                >
                  <img
                    :src="selectedRoomPhoto"
                    :alt="
                      selectedRoom?.RoomCategoryName ||
                      selectedRoom?.RoomCategoryShortName ||
                      hotelData.HotelName
                    "
                    class="h-full w-full object-cover"
                  />
                </div>
                <div class="min-w-0">
                  <div class="text-lg font-semibold text-slate-900">{{ hotelData.HotelName }}</div>
                  <div class="mt-1 text-sm text-slate-500">{{ hotelData.address }}</div>
                  <div
                    v-if="selectedRoom"
                    class="mt-3 flex items-center gap-2 text-sm font-medium text-slate-700"
                  >
                    <v-icon :icon="mdiBedOutline" size="16" />
                    <span>{{
                      selectedRoom.RoomCategoryName || selectedRoom.RoomCategoryShortName
                    }}</span>
                  </div>
                </div>
              </div>
            </v-card-text>
          </v-card>

          <v-card class="rounded-3xl" variant="outlined" elevation="0">
            <v-card-text class="p-5">
              <div class="mb-4 text-lg font-semibold text-slate-900">Параметры поездки</div>

              <div class="grid gap-4 md:grid-cols-2">
                <v-card
                  class="rounded-2xl border border-slate-200 shadow-none"
                  color="surfaceVariant"
                  @click="dateModalOpen = true"
                >
                  <v-card-text class="p-4">
                    <div class="text-xs uppercase tracking-[0.16em] text-slate-500">Даты</div>
                    <div class="mt-2 flex items-center gap-2 text-sm text-slate-900">
                      <v-icon :icon="mdiCalendarMonthOutline" size="18" />
                      <span v-if="bookingDates.checkIn && bookingDates.checkOut">
                        {{ beautifyDate(bookingDates.checkIn) }} -
                        {{ beautifyDate(bookingDates.checkOut) }}
                      </span>
                      <span v-else>Выберите даты проживания</span>
                    </div>
                  </v-card-text>
                </v-card>

                <SetGuestSelector v-model:peaple-count="peopleCount" variant="listing" />
              </div>
            </v-card-text>
          </v-card>

          <GuestForm
            :pending="submitPending"
            :submit-error="submitError"
            :people-count="peopleCount"
            :is-alean="true"
            @submit="handleSubmit"
          />
        </section>

        <aside>
          <v-card
            class="rounded-3xl border border-slate-200 shadow-sm lg:sticky lg:top-20"
            elevation="0"
          >
            <v-card-text class="p-5">
              <div class="mb-4 flex items-center gap-3">
                <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50">
                  <v-icon :icon="mdiCheckCircleOutline" class="text-sky-600" />
                </div>
                <div>
                  <div class="text-lg font-semibold text-slate-900">Актуальные тарифы</div>
                  <div class="text-sm text-slate-500">
                    Запрашиваются с Alean повторно на странице
                  </div>
                </div>
              </div>

              <v-progress-linear v-if="offersLoading" indeterminate color="primary" rounded />

              <v-alert
                v-else-if="offersError"
                type="warning"
                variant="tonal"
                rounded="xl"
                :text="offersError"
              />

              <div v-else-if="calculation?.offers.length" class="space-y-3">
                <v-radio-group v-model="selectedOfferKey" color="primary" hide-details>
                  <div
                    v-for="offer in calculation.offers"
                    :key="offer.offerKey"
                    class="rounded-2xl border border-slate-200 p-4 transition-colors"
                    :class="
                      selectedOfferKey === offer.offerKey
                        ? 'border-primary bg-slate-50'
                        : 'bg-white'
                    "
                  >
                    <div class="flex items-start gap-2">
                      <v-radio :value="offer.offerKey" class="offer-radio mt-1" density="compact" />
                      <div class="min-w-0 flex-1">
                        <div class="text-lg font-semibold text-slate-900">
                          {{ offer.totalPrice.toLocaleString('ru-RU') }} ₽
                        </div>
                        <div class="mt-1 text-sm text-slate-500">
                          {{ offer.packetName }}
                        </div>
                        <div class="mt-1 text-sm text-slate-700">
                          {{ offer.placingName }}
                        </div>
                        <div class="mt-2 text-sm text-slate-500">
                          За {{ offer.nightsCount }} ночей,
                          {{ offer.dailyPrice.toLocaleString('ru-RU') }} ₽ за ночь
                        </div>
                      </div>
                    </div>
                  </div>
                </v-radio-group>

                <v-divider class="my-2" />

                <div v-if="selectedOffer" class="flex items-center justify-between">
                  <span class="text-base font-semibold text-slate-900">Выбранный тариф</span>
                  <span class="text-2xl font-semibold text-slate-900">
                    {{ selectedOffer.totalPrice.toLocaleString('ru-RU') }} ₽
                  </span>
                </div>
              </div>

              <v-alert
                v-else-if="calculation && calculation.offers.length === 0"
                type="info"
                variant="tonal"
                rounded="xl"
                text="На выбранные даты и состав гостей вариантов размещения нет."
              />

              <div v-else class="text-sm text-slate-500">
                Выберите даты и количество гостей, чтобы получить доступные варианты размещения.
              </div>
            </v-card-text>
          </v-card>
        </aside>
      </div>

      <BookingSetDateModal
        v-model="dateModalOpen"
        :date-from="bookingDates.checkIn"
        :date-to="bookingDates.checkOut"
        @save="handleDateSave"
      />
    </template>
  </div>
</template>

<style>
  .offer-radio:deep(.v-selection-control) {
    min-width: auto;
  }

  .offer-radio:deep(.v-selection-control__wrapper) {
    margin-inline-end: 0;
  }
</style>
