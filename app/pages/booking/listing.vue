<script setup lang="ts">
  import type { ManualListingDataResponse } from '#shared/types/response/listing.response';
  import { mdiArrowLeft, mdiCalendarMonthOutline, mdiCashCheck, mdiHomeCityOutline } from '@mdi/js';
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

  interface ManualBookingCalculationResponse {
    listingId: number;
    roomId: number | null;
    listingTitle: string;
    roomName: string | null;
    isHotelType: boolean;
    price: {
      totalPrice: number;
      dailyPrice: number;
      nightsCount: number;
      prepay: number;
      atCheckIn: number;
    };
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

  const listingId = parsePositiveNumber(route.query.listingId);

  if (!listingId) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Не указан объект для бронирования',
    });
  }

  const roomId = ref<number | null>(parsePositiveNumber(route.query.roomId));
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
  const submitPending = ref(false);
  const submitError = ref(false);
  const priceLoading = ref(false);
  const priceError = ref('');
  const priceResult = ref<ManualBookingCalculationResponse | null>(null);
  const submitSuccess = ref(false);

  const { data: listingData, error: listingError } = await useAsyncData(
    `booking-listing-${listingId}`,
    () => requestFetch<ManualListingDataResponse>(`/api/listing/${listingId}`),
  );

  const selectedRoom = computed(() => {
    if (!listingData.value || !roomId.value) {
      return null;
    }

    return listingData.value.rooms.find((room) => room.id === roomId.value) || null;
  });

  const backLink = computed(() => {
    return {
      path: `/listing/${listingId}`,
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
      path: '/booking/listing',
      query: {
        listingId: String(listingId),
        ...(roomId.value ? { roomId: String(roomId.value) } : {}),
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

  async function loadPrice() {
    if (!bookingDates.value.checkIn || !bookingDates.value.checkOut) {
      priceResult.value = null;
      priceError.value = '';
      return;
    }

    if (listingData.value?.isHotelType && !roomId.value) {
      priceResult.value = null;
      priceError.value = 'Для этого объекта нужно выбрать конкретный номер.';
      return;
    }

    try {
      priceLoading.value = true;
      priceError.value = '';
      priceResult.value = await $fetch<ManualBookingCalculationResponse>(
        '/api/booking/listing/calculate',
        {
          method: 'POST',
          body: {
            listingId,
            roomId: roomId.value,
            checkIn: bookingDates.value.checkIn.toISOString().slice(0, 10),
            checkOut: bookingDates.value.checkOut.toISOString().slice(0, 10),
            adults: peopleCount.value.adults,
            childrenAges: peopleCount.value.childrenAges,
          },
        },
      );
    } catch (error: unknown) {
      const requestError = error as RequestErrorLike;
      priceResult.value = null;
      priceError.value =
        requestError.data?.message ||
        requestError.statusMessage ||
        'Не удалось рассчитать стоимость бронирования.';
    } finally {
      priceLoading.value = false;
    }
  }

  async function handleSubmit(formData: BookingFormData) {
    if (!bookingDates.value.checkIn || !bookingDates.value.checkOut || !priceResult.value) {
      return;
    }

    try {
      submitPending.value = true;
      submitError.value = false;

      await $fetch('/api/booking/listing/checkout', {
        method: 'POST',
        body: {
          listingId,
          roomId: roomId.value,
          checkIn: bookingDates.value.checkIn.toISOString().slice(0, 10),
          checkOut: bookingDates.value.checkOut.toISOString().slice(0, 10),
          adults: peopleCount.value.adults,
          childrenAges: peopleCount.value.childrenAges,
          ...formData,
        },
      });

      submitSuccess.value = true;
    } catch (error) {
      console.error('Ошибка при создании бронирования:', error);
      submitError.value = true;
    } finally {
      submitPending.value = false;
    }
  }

  watch(
    [bookingDates, peopleCount],
    async () => {
      await syncRouteQuery();
      await loadPrice();
    },
    { deep: true, immediate: true },
  );

  watch(roomId, async () => {
    await syncRouteQuery();
    await loadPrice();
  });
</script>

<template>
  <div class="mx-auto max-w-6xl px-4 py-6 md:px-6">
    <v-alert
      v-if="listingError"
      type="error"
      variant="tonal"
      rounded="xl"
      text="Не удалось загрузить данные объекта для бронирования."
    />

    <template v-else-if="listingData">
      <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div class="text-sm text-slate-500">Страница оформления брони</div>
          <h1 class="mt-1 text-3xl font-semibold text-slate-900">{{ listingData.title }}</h1>
        </div>

        <v-btn :prepend-icon="mdiArrowLeft" variant="outlined" rounded="xl" :to="backLink">
          Вернуться к объекту
        </v-btn>
      </div>

      <div v-if="submitSuccess" class="mx-auto max-w-2xl">
        <v-sheet rounded="xl" border class="px-6 py-8 text-center">
          <div class="text-2xl font-semibold text-slate-900">Заявка успешно отправлена</div>
          <p class="mt-3 text-slate-500">
            Мы передали заявку менеджеру. С вами свяжутся для подтверждения деталей бронирования.
          </p>
          <div class="mt-6 flex justify-center">
            <v-btn color="primary" rounded="xl" :to="backLink">Вернуться к объекту</v-btn>
          </div>
        </v-sheet>
      </div>

      <div v-else class="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section class="space-y-6">
          <v-card class="rounded-3xl border border-slate-200 shadow-sm" elevation="0">
            <v-card-text class="p-5">
              <div class="flex items-start gap-4">
                <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100">
                  <v-icon :icon="mdiHomeCityOutline" class="text-slate-600" />
                </div>
                <div class="min-w-0">
                  <div class="text-lg font-semibold text-slate-900">{{ listingData.title }}</div>
                  <div class="mt-1 text-sm text-slate-500">{{ listingData.address }}</div>
                  <div v-if="selectedRoom" class="mt-3 text-sm font-medium text-slate-700">
                    Выбранный номер: {{ selectedRoom.name }}
                  </div>
                </div>
              </div>
            </v-card-text>
          </v-card>

          <v-card class="rounded-3xl border border-slate-200 shadow-sm" elevation="0">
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
                <div class="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50">
                  <v-icon :icon="mdiCashCheck" class="text-emerald-600" />
                </div>
                <div>
                  <div class="text-lg font-semibold text-slate-900">Расчет стоимости</div>
                  <div class="text-sm text-slate-500">Цена рассчитывается на сервере</div>
                </div>
              </div>

              <v-progress-linear v-if="priceLoading" indeterminate color="primary" rounded />

              <v-alert
                v-else-if="priceError"
                type="warning"
                variant="tonal"
                rounded="xl"
                :text="priceError"
              />

              <div v-else-if="priceResult" class="space-y-3">
                <div class="flex items-center justify-between text-sm">
                  <span class="text-slate-500">За период</span>
                  <span class="font-medium text-slate-900"
                    >{{ priceResult.price.nightsCount }} ночей</span
                  >
                </div>
                <div class="flex items-center justify-between text-sm">
                  <span class="text-slate-500">Средняя цена за ночь</span>
                  <span class="font-medium text-slate-900">
                    {{ priceResult.price.dailyPrice.toLocaleString('ru-RU') }} ₽
                  </span>
                </div>
                <div class="flex items-center justify-between text-sm">
                  <span class="text-slate-500">Предоплата</span>
                  <span class="font-medium text-slate-900">
                    {{ priceResult.price.prepay.toLocaleString('ru-RU') }} ₽
                  </span>
                </div>
                <div class="flex items-center justify-between text-sm">
                  <span class="text-slate-500">При заселении</span>
                  <span class="font-medium text-slate-900">
                    {{ priceResult.price.atCheckIn.toLocaleString('ru-RU') }} ₽
                  </span>
                </div>

                <v-divider class="my-2" />

                <div class="flex items-center justify-between">
                  <span class="text-base font-semibold text-slate-900">Итого</span>
                  <span class="text-2xl font-semibold text-slate-900">
                    {{ priceResult.price.totalPrice.toLocaleString('ru-RU') }} ₽
                  </span>
                </div>
              </div>

              <div v-else class="text-sm text-slate-500">
                Выберите даты и количество гостей, чтобы получить актуальную стоимость.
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
