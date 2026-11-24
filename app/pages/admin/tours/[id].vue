<script setup lang="ts">
  import { mdiAccountSearchOutline, mdiAirplane, mdiArrowLeft } from '@mdi/js';
  import { SCOPES } from '#shared/auth/scopes';
  import type {
    AleanTourBookingAdminDetail,
    AleanTourBookingAdminStatus,
    AleanTourBookingAdminTourist,
    AleanTourBookingAdminUpdate,
    AleanTourBookingAdminUser,
  } from '#shared/types/response/alean-tour-booking-admin.response';
  import { formatDays, getWordWithProperEnding } from '#shared/utils/wordForms';
  import type { ListingBookingUserResponse } from '~/common/types/booking-admin';
  import { apiFetch } from '~/common/api/client';
  import { useNotificationStore } from '~/common/notifications/useNotifications';
  import UserSearchDialog from '~/common/ui/booking/admin/UserSearchDialog.vue';
  import PhoneInput from '~/common/ui/inputs/PhoneInput.vue';
  import { useMutation } from '@pinia/colada';

  definePageMeta({
    layout: 'admin',
    requiredScopes: [SCOPES.ADMIN, SCOPES.MANAGER],
  });

  const route = useRoute();
  const tourId = computed(() => Number(route.params.id));
  const mode = ref<'view' | 'edit'>('view');
  const userSearchOpen = ref(false);
  const saving = ref(false);
  const saveError = ref<string | null>(null);
  const photoFailed = ref(false);

  const statusItems = [
    { title: 'Не подтверждено', value: 'NOT_CONFIRMED' },
    { title: 'Предоплата внесена', value: 'PREPAID' },
    { title: 'Полностью оплачено', value: 'PAID' },
    { title: 'Отменено', value: 'CANCELLED' },
  ] satisfies Array<{ title: string; value: AleanTourBookingAdminStatus }>;

  const genderItems = [
    { title: 'Мужской', value: 'MALE' },
    { title: 'Женский', value: 'FEMALE' },
  ];
  const documentItems = [
    { title: 'Паспорт РФ', value: 'PASSPORT' },
    { title: 'Загранпаспорт', value: 'FOREIGN_PASSPORT' },
    { title: 'Свидетельство о рождении', value: 'BIRTH_CERTIFICATE' },
  ];

  function documentTypeLabel(type: string) {
    if (type === 'BIRTH_CERTIFICATE') return 'Свидетельство о рождении';
    if (type === 'FOREIGN_PASSPORT') return 'Загранпаспорт';
    return 'Паспорт РФ';
  }

  const { data, status, error } = await useAsyncData(
    () => `admin-tour-booking:${tourId.value}`,
    () => apiFetch<AleanTourBookingAdminDetail>(`/api/alean-tours/admin/${tourId.value}`),
    { watch: [tourId] },
  );

  const tour = computed(() => data.value ?? null);
  const money = new Intl.NumberFormat('ru-RU');
  const stayDateFormat = new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const form = reactive({
    status: 'NOT_CONFIRMED' as AleanTourBookingAdminStatus,
    userId: null as number | null,
    user: null as AleanTourBookingAdminUser | null,
    contactEmail: '',
    contactPhone: '',
    tourists: [] as AleanTourBookingAdminTourist[],
  });

  const linkedLabel = computed(() => accountLabel(form.user));
  const canReserve = computed(() =>
    Boolean(
      tour.value &&
      tour.value.searchToken &&
      tour.value.abodeLine &&
      tour.value.transportationLine,
    ),
  );

  watch(
    () => tour.value?.photo,
    () => {
      photoFailed.value = false;
    },
  );

  function accountLabel(user: AleanTourBookingAdminUser | null) {
    if (!user) return '';
    const name = [user.name, user.surname].filter(Boolean).join(' ');
    return name || user.email || 'Аккаунт привязан';
  }

  function fillForm(current: AleanTourBookingAdminDetail) {
    form.status = current.status;
    form.userId = current.user?.id ?? null;
    form.user = current.user ? { ...current.user } : null;
    form.contactEmail = current.contactEmail;
    form.contactPhone = current.contactPhone;
    form.tourists = current.tourists.map((tourist) => ({ ...tourist }));
    saveError.value = null;
  }

  watch(
    tour,
    (current) => {
      if (current && mode.value === 'view') {
        fillForm(current);
      }
    },
    { immediate: true },
  );

  function openEdit() {
    if (tour.value) fillForm(tour.value);
    mode.value = 'edit';
  }

  function applyUser(user: ListingBookingUserResponse) {
    form.userId = user.id;
    form.user = {
      id: user.id,
      name: user.name,
      surname: user.surname,
      email: user.email,
      phone: user.phone,
    };
    if (user.email) form.contactEmail = user.email;
    if (user.phone) form.contactPhone = user.phone;

    const first = form.tourists[0];
    if (!first) return;
    if (user.name) first.firstName = user.name;
    if (user.surname) first.lastName = user.surname;
    if (user.patronymic) first.middleName = user.patronymic;
    if (user.phone) first.phone = user.phone;
  }

  function unlinkUser() {
    form.userId = null;
    form.user = null;
  }

  function formatStayDate(value: string) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
    if (!match) return value;
    const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return stayDateFormat.format(date).replace(/\s*г\.?$/, '');
  }

  function statusLabel(value: AleanTourBookingAdminStatus) {
    return statusItems.find((item) => item.value === value)?.title ?? value;
  }

  function statusColor(value: AleanTourBookingAdminStatus) {
    switch (value) {
      case 'NOT_CONFIRMED':
        return 'orange';
      case 'PREPAID':
        return 'blue';
      case 'PAID':
        return 'green';
      case 'CANCELLED':
        return 'red';
    }
  }

  function adultsPhrase(count: number) {
    const absolute = Math.abs(count);
    const last = absolute % 10;
    const lastTwo = absolute % 100;
    const word = last === 1 && lastTwo !== 11 ? 'взрослый' : 'взрослых';
    return `${count} ${word}`;
  }

  function guestsPhrase(adults: number, ages: number[]) {
    const adultsLabel = adultsPhrase(adults);
    if (!ages.length) return adultsLabel;
    if (ages.length === 1) return `${adultsLabel}, ребёнок ${ages[0]}`;
    const last = ages[ages.length - 1];
    return `${adultsLabel}, дети ${ages.slice(0, -1).join(', ')} и ${last}`;
  }

  function personName(parts: Array<string | null | undefined>) {
    return parts.filter(Boolean).join(' ');
  }

  function phoneHref(phone: string) {
    return `tel:${phone.replace(/[^\d+]/g, '')}`;
  }

  function touristTitle(tourist: AleanTourBookingAdminTourist, index: number) {
    if (tourist.kind === 'CHILD') {
      return tourist.childAge != null
        ? `Ребёнок, ${getWordWithProperEnding(tourist.childAge, 'год')}`
        : `Ребёнок ${index + 1}`;
    }
    return index === 0 ? 'Взрослый, заказчик' : `Взрослый ${index + 1}`;
  }

  function flightTitle(direction: 'OUTBOUND' | 'INBOUND') {
    return direction === 'OUTBOUND' ? 'Туда' : 'Обратно';
  }

  async function save() {
    if (!tour.value || saving.value) return;

    saving.value = true;
    saveError.value = null;

    const body: AleanTourBookingAdminUpdate = {
      status: form.status,
      userId: form.userId,
      contactEmail: form.contactEmail,
      contactPhone: form.contactPhone,
      tourists: form.tourists.map((tourist) => ({
        id: tourist.id,
        lastName: tourist.lastName,
        firstName: tourist.firstName,
        middleName: tourist.middleName?.trim() || null,
        lastNameLat: tourist.lastNameLat,
        firstNameLat: tourist.firstNameLat,
        middleNameLat: tourist.middleNameLat?.trim() || null,
        birthday: tourist.birthday,
        gender: tourist.gender,
        documentType: tourist.documentType,
        documentNumber: tourist.documentNumber,
        documentIssuedAt: tourist.documentIssuedAt,
        documentCountry: tourist.documentCountry,
        phone: tourist.phone,
      })),
    };

    try {
      data.value = await apiFetch<AleanTourBookingAdminDetail>(
        `/api/alean-tours/admin/${tour.value.id}`,
        { method: 'PATCH', body },
      );
      mode.value = 'view';
    } catch {
      saveError.value = 'Не удалось сохранить заявку';
    } finally {
      saving.value = false;
    }
  }

  const notifications = useNotificationStore();
  const reserveMutation = useMutation({
    mutation: (id: number) =>
      apiFetch<{ tour: AleanTourBookingAdminDetail; warning: string | null }>(
        `/api/alean-tours/admin/${id}/reserve`,
        {
          method: 'POST',
          alerts: { error: true },
          errorMessage: 'Не удалось создать заявку в Алеане',
        },
      ),
    onSuccess(result) {
      data.value = result.tour;
      const orderNumber = result.tour.orderBookNumber;
      notifications.success(
        orderNumber
          ? `Заявка №${orderNumber} создана в Алеане. Оплатите тур в личном кабинете Алеана.`
          : 'Заявка создана в Алеане. Оплатите тур в личном кабинете Алеана.',
        'Алеан',
      );

      if (result.warning) {
        notifications.warning(result.warning);
      }
    },
  });
  const reservePending = computed(() => reserveMutation.isLoading.value);
</script>

<template>
  <div class="space-y-5">
    <NuxtLink
      to="/admin/tours"
      class="inline-flex items-center gap-1 text-sm font-medium text-md3-primary no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary"
    >
      <v-icon :icon="mdiArrowLeft" size="18" />
      К списку туров
    </NuxtLink>

    <v-alert v-if="error" type="error" variant="tonal" text="Не удалось загрузить заявку" />
    <div v-else-if="status === 'pending' && !tour" class="flex justify-center py-12">
      <v-progress-circular indeterminate color="primary" />
    </div>

    <template v-else-if="tour">
      <header class="relative overflow-hidden rounded-[28px] bg-md3-primary text-md3-onPrimary">
        <img
          v-if="tour.photo && !photoFailed"
          :src="tour.photo"
          alt=""
          class="absolute inset-0 h-full w-full object-cover"
          @error="photoFailed = true"
        />
        <div
          v-if="tour.photo && !photoFailed"
          class="absolute inset-0 bg-[linear-gradient(105deg,var(--md3-primary)_0%,color-mix(in_srgb,var(--md3-primary)_86%,transparent)_46%,color-mix(in_srgb,var(--md3-primary)_28%,transparent)_100%)]"
        />
        <svg
          v-else
          viewBox="0 0 320 180"
          class="pointer-events-none absolute -right-6 -top-8 h-56 w-[28rem]"
          aria-hidden="true"
        >
          <circle cx="230" cy="70" r="78" class="fill-md3-primaryContainer opacity-80" />
          <path
            d="M18 132C88 132 120 64 214 42"
            class="fill-none stroke-md3-primaryContainer"
            stroke-width="3"
            stroke-linecap="round"
          />
          <g transform="translate(214 42) rotate(68) scale(1.15)">
            <path :d="mdiAirplane" class="fill-md3-primary" transform="translate(-12 -12)" />
          </g>
        </svg>

        <div
          class="relative flex flex-col gap-5 p-4 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:p-8"
        >
          <div class="min-w-0 max-w-3xl">
            <v-chip :color="statusColor(tour.status)" variant="tonal" size="small">
              {{ statusLabel(tour.status) }}
            </v-chip>
            <div
              class="mt-3 flex flex-wrap items-center gap-2 text-xs text-md3-primaryContainer lg:mt-4 lg:gap-3 lg:text-sm"
            >
              <span>{{ tour.departCityName }}</span>
              <span class="h-px w-8 bg-md3-primaryContainer lg:w-10" />
              <v-icon :icon="mdiAirplane" size="16" />
              <span class="h-px w-8 bg-md3-primaryContainer lg:w-10" />
              <span>{{ tour.city || tour.hotelName }}</span>
            </div>
            <h1
              class="m-0 mt-2 max-w-3xl text-base font-semibold leading-tight text-white lg:mt-3 lg:text-2xl"
            >
              {{ tour.hotelName }}
            </h1>
            <p class="mb-0 mt-1 text-sm text-md3-primaryFixed lg:mt-2 lg:text-base">
              {{ tour.roomName }}
            </p>
            <p class="mb-0 mt-3 text-sm font-semibold leading-5 lg:mt-4 lg:text-base lg:leading-6">
              {{ formatStayDate(tour.checkIn) }} — {{ formatStayDate(tour.checkOut) }}
            </p>
            <p class="mb-0 mt-1 text-xs text-md3-primaryContainer lg:text-sm">
              {{ formatDays(tour.nights) }}
            </p>
          </div>

          <div
            class="w-full rounded-2xl bg-md3-surfaceContainerLowest p-4 text-md3-onSurface lg:w-80 lg:shrink-0 lg:p-5"
          >
            <p class="m-0 text-xl font-semibold tabular-nums leading-none lg:text-2xl">
              {{ money.format(tour.totalPrice) }} ₽
            </p>
            <p class="mb-0 mt-3 text-sm tabular-nums text-md3-onSurfaceVariant">
              Проживание {{ money.format(tour.stayPrice) }} ₽
            </p>
            <p class="mb-0 mt-1 text-sm tabular-nums text-md3-onSurfaceVariant">
              Перелёт {{ money.format(tour.flightPrice) }} ₽
            </p>
            <p class="mb-0 mt-1 text-sm tabular-nums text-md3-onSurfaceVariant">
              Трансфер {{ money.format(tour.transferPrice) }} ₽
            </p>
            <p class="mb-0 mt-2 text-sm font-medium tabular-nums text-md3-onPrimaryContainer">
              Прибыль {{ money.format(tour.profit) }} ₽
            </p>
          </div>
        </div>
      </header>

      <div class="flex flex-wrap gap-2">
        <v-btn
          :variant="mode === 'view' ? 'flat' : 'outlined'"
          color="primary"
          @click="mode = 'view'"
        >
          Просмотр
        </v-btn>
        <v-btn :variant="mode === 'edit' ? 'flat' : 'outlined'" color="primary" @click="openEdit">
          Редактирование
        </v-btn>
        <v-btn
          v-if="!tour.syncedWithAlean"
          color="primary"
          variant="tonal"
          :loading="reservePending"
          :disabled="!canReserve || reservePending"
          @click="reserveMutation.mutate(tour.id)"
        >
          Создать в Алеан
        </v-btn>
      </div>
      <v-alert
        v-if="tour.syncedWithAlean"
        type="info"
        variant="tonal"
        text="Заявка создана в Алеане. Оплатите тур в личном кабинете Алеана."
      />
      <p v-else-if="!canReserve" class="m-0 text-sm text-md3-onSurfaceVariant">
        Выбор тура для кабинета не сохранён
      </p>

      <section
        v-if="tour.syncedWithAlean"
        class="rounded-3xl bg-md3-primaryContainer px-6 py-6 text-md3-onPrimaryContainer"
      >
        <h2 class="m-0 text-base font-semibold">Кабинет Алеана</h2>
        <p class="mb-0 mt-2 text-sm">Синхронизировано с Алеаном</p>
        <dl class="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <dt>Номер заявки</dt>
            <dd class="m-0 font-semibold">{{ tour.orderBookNumber }}</dd>
          </div>
          <div>
            <dt>Срок автоснятия</dt>
            <dd class="m-0 font-semibold">
              {{ tour.aleanAutoAvoidDate ? formatStayDate(tour.aleanAutoAvoidDate) : '—' }}
            </dd>
          </div>
          <div>
            <dt>Сумма</dt>
            <dd class="m-0 font-semibold">
              {{ tour.aleanInvoiceTotal || '—' }} {{ tour.aleanCurrency }}
            </dd>
          </div>
          <div>
            <dt>Оплатить до</dt>
            <dd class="m-0 font-semibold">
              {{ tour.aleanPayDate ? formatStayDate(tour.aleanPayDate) : '—' }}
            </dd>
          </div>
          <div>
            <dt>Номер счёта</dt>
            <dd class="m-0 font-semibold">{{ tour.aleanInvoiceNumber || '—' }}</dd>
          </div>
          <div>
            <dt>Дата счёта</dt>
            <dd class="m-0 font-semibold">
              {{ tour.aleanInvoiceDate ? formatStayDate(tour.aleanInvoiceDate) : '—' }}
            </dd>
          </div>
          <div>
            <dt>Статус счёта</dt>
            <dd class="m-0 font-semibold">{{ tour.aleanInvoiceStatus || '—' }}</dd>
          </div>
          <div>
            <dt>Полная оплата</dt>
            <dd class="m-0 font-semibold">{{ tour.aleanFullPayment || '—' }}</dd>
          </div>
          <div>
            <dt>Штраф</dt>
            <dd class="m-0 font-semibold">{{ tour.aleanPenalty || '—' }}</dd>
          </div>
          <div>
            <dt>Можно снять</dt>
            <dd class="m-0 font-semibold">
              {{ tour.aleanCanAvoid == null ? '—' : tour.aleanCanAvoid ? 'Да' : 'Нет' }}
            </dd>
          </div>
          <div>
            <dt>Штраф за снятие</dt>
            <dd class="m-0 font-semibold">{{ tour.aleanAvoidSum || '—' }}</dd>
          </div>
        </dl>
      </section>

      <div v-if="mode === 'view'" class="grid gap-x-6 gap-y-6 lg:grid-cols-2">
        <section class="rounded-3xl bg-md3-primaryContainer px-6 py-6 text-md3-onPrimaryContainer">
          <h2 class="m-0 text-base font-semibold">Контакт</h2>
          <a
            :href="phoneHref(tour.contactPhone)"
            class="mt-2 inline-block text-lg font-semibold text-md3-onPrimaryContainer no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary"
          >
            {{ tour.contactPhone }}
          </a>
          <a
            :href="`mailto:${tour.contactEmail}`"
            class="mt-1 block text-sm text-md3-onPrimaryContainer no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary"
          >
            {{ tour.contactEmail }}
          </a>
          <p class="mb-0 mt-2 text-sm">
            {{ accountLabel(tour.user) || 'Аккаунт не привязан' }}
          </p>
        </section>

        <section class="rounded-3xl bg-md3-surfaceContainerLow px-6 py-6">
          <h2 class="m-0 text-base font-semibold text-md3-onSurface">Поездка</h2>
          <div class="mt-3 space-y-1 text-sm leading-5 text-md3-onSurface">
            <p class="m-0">{{ tour.packetName }}</p>
            <p v-if="tour.tourName" class="m-0">{{ tour.tourName }}</p>
            <p class="m-0">{{ tour.placing }}</p>
            <p class="m-0">{{ guestsPhrase(tour.adults, tour.childrenAges) }}</p>
            <p v-if="tour.city" class="m-0">{{ tour.city }}</p>
            <p v-if="tour.confirmRequired" class="m-0 font-medium text-md3-primary">
              Подтверждение по запросу
            </p>
          </div>
        </section>

        <section class="lg:col-span-2">
          <h2 class="m-0 text-base font-semibold text-md3-onSurface">Туристы</h2>
          <div class="mt-4 grid gap-x-12 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
            <article
              v-for="(tourist, index) in tour.tourists"
              :key="tourist.id"
              class="border-0 border-l-4 border-solid border-md3-primary pl-4"
            >
              <p class="m-0 text-sm text-md3-onSurfaceVariant">
                {{ touristTitle(tourist, index) }}
              </p>
              <h3 class="mb-0 mt-1 text-base font-semibold leading-6 text-md3-onSurface">
                {{ personName([tourist.lastName, tourist.firstName, tourist.middleName]) }}
              </h3>
              <p class="mb-0 mt-1 text-sm text-md3-onSurfaceVariant">
                {{ personName([tourist.lastNameLat, tourist.firstNameLat, tourist.middleNameLat]) }}
              </p>
              <p class="mb-0 mt-3 text-sm text-md3-onSurface">
                {{ tourist.gender === 'MALE' ? 'Мужской' : 'Женский' }},
                {{ formatStayDate(tourist.birthday) }}
              </p>
              <p class="mb-0 mt-1 text-sm text-md3-onSurfaceVariant">
                {{ documentTypeLabel(tourist.documentType) }}
                {{ tourist.documentNumber }}
              </p>
              <p class="mb-0 mt-1 text-sm text-md3-onSurfaceVariant">
                {{ tourist.documentCountry }}, выдан {{ formatStayDate(tourist.documentIssuedAt) }}
              </p>
              <a
                :href="phoneHref(tourist.phone)"
                class="mt-2 inline-block text-sm text-md3-onSurface no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary"
              >
                {{ tourist.phone }}
              </a>
            </article>
          </div>
        </section>

        <section v-if="tour.flight" class="lg:col-span-2">
          <h2 class="m-0 text-base font-semibold text-md3-onSurface">Перелёт</h2>
          <div class="mt-4 grid gap-x-12 gap-y-6 lg:grid-cols-3">
            <article
              v-for="leg in tour.flight.legs"
              :key="`${leg.direction}-${leg.flightNumber}`"
              class="rounded-3xl bg-md3-surfaceContainerLow px-5 py-5"
            >
              <h3 class="m-0 text-base font-semibold text-md3-onSurface">
                {{ flightTitle(leg.direction) }}
              </h3>
              <p
                class="mb-0 mt-2 text-lg font-semibold tabular-nums leading-none text-md3-onSurface"
              >
                {{ leg.departureTime }} — {{ leg.arrivalTime }}
              </p>
              <p class="mb-0 mt-2 text-sm text-md3-onSurface">
                {{ leg.departureAirport }} — {{ leg.arrivalAirport }}
              </p>
              <p class="mb-0 mt-2 text-sm text-md3-onSurfaceVariant">
                {{ formatStayDate(leg.date) }}
              </p>
              <p class="mb-0 mt-1 text-sm text-md3-onSurfaceVariant">{{ leg.flightNumber }}</p>
              <p v-if="leg.carrier" class="mb-0 mt-1 text-sm text-md3-onSurfaceVariant">
                {{ leg.carrier }}
              </p>
              <p v-if="leg.duration" class="mb-0 mt-1 text-sm text-md3-onSurfaceVariant">
                {{ leg.duration }}
              </p>
            </article>
            <div
              class="space-y-1 rounded-3xl bg-md3-primaryContainer px-5 py-5 text-sm text-md3-onPrimaryContainer"
            >
              <p v-if="tour.flight.placeClass" class="m-0">{{ tour.flight.placeClass }}</p>
              <p class="m-0">Багаж туда: {{ tour.flight.withBaggage ? 'есть' : 'нет' }}</p>
              <p class="m-0">Багаж обратно: {{ tour.flight.backWithBaggage ? 'есть' : 'нет' }}</p>
              <p v-if="tour.flight.baggagePlaces != null" class="m-0">
                Мест багажа: {{ tour.flight.baggagePlaces }}
              </p>
              <p class="m-0">
                {{ tour.flight.refundable ? 'Тариф туда возвратный' : 'Тариф туда невозвратный' }}
              </p>
              <p class="m-0">
                {{
                  tour.flight.backRefundable
                    ? 'Тариф обратно возвратный'
                    : 'Тариф обратно невозвратный'
                }}
              </p>
            </div>
          </div>
          <ul v-if="tour.flight.services.length" class="mb-0 mt-4 list-none space-y-1 p-0 text-sm">
            <li v-for="service in tour.flight.services" :key="service">{{ service }}</li>
          </ul>
        </section>

        <section class="rounded-3xl bg-md3-surfaceContainerLow px-6 py-6 lg:col-span-2">
          <h2 class="m-0 text-base font-semibold text-md3-onSurface">Трансфер и услуги</h2>
          <div class="mt-4 grid gap-x-12 gap-y-6 lg:grid-cols-3">
            <div v-if="tour.transfer">
              <p class="m-0 text-sm font-semibold text-md3-onSurface">{{ tour.transfer.name }}</p>
              <p class="mb-0 mt-1 text-sm tabular-nums text-md3-onSurface">
                {{ money.format(tour.transfer.price) }} ₽
              </p>
              <a
                v-if="tour.transfer.forConnect"
                :href="phoneHref(tour.transfer.forConnect)"
                class="mt-2 inline-block text-sm text-md3-onSurface no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-md3-primary"
              >
                Телефон для встречи {{ tour.transfer.forConnect }}
              </a>
              <p v-if="tour.transfer.nameBoard" class="mb-0 mt-1 text-sm text-md3-onSurfaceVariant">
                Табличка: {{ tour.transfer.nameBoard }}
              </p>
              <p v-if="tour.transfer.wishes" class="mb-0 mt-1 text-sm text-md3-onSurfaceVariant">
                Комментарий: {{ tour.transfer.wishes }}
              </p>
            </div>
            <p v-else class="m-0 text-sm text-md3-onSurfaceVariant">Трансфер не выбран</p>

            <div v-if="tour.meals.length">
              <h3 class="m-0 text-sm font-semibold text-md3-onSurface">Питание</h3>
              <ul class="mb-0 mt-2 list-none space-y-1 p-0 text-sm text-md3-onSurface">
                <li v-for="meal in tour.meals" :key="meal">{{ meal }}</li>
              </ul>
            </div>
            <div v-if="tour.services.length">
              <h3 class="m-0 text-sm font-semibold text-md3-onSurface">Услуги</h3>
              <ul class="mb-0 mt-2 list-none space-y-1 p-0 text-sm text-md3-onSurface">
                <li v-for="service in tour.services" :key="service">{{ service }}</li>
              </ul>
            </div>
          </div>
        </section>
      </div>

      <form v-else class="grid gap-6 lg:grid-cols-2" @submit.prevent="save">
        <section
          class="rounded-3xl bg-md3-primaryContainer px-6 py-6 text-md3-onPrimaryContainer lg:col-span-2"
        >
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 class="m-0 text-base font-semibold">Аккаунт</h2>
              <p class="mb-0 mt-2 text-lg font-semibold leading-tight">
                {{ linkedLabel || 'Аккаунт не привязан' }}
              </p>
            </div>
            <div class="flex gap-2">
              <v-btn
                size="small"
                variant="flat"
                color="primary"
                :prepend-icon="mdiAccountSearchOutline"
                @click="userSearchOpen = true"
              >
                {{ linkedLabel ? 'Сменить' : 'Найти' }}
              </v-btn>
              <v-btn v-if="form.userId" size="small" variant="text" @click="unlinkUser">
                Отвязать
              </v-btn>
            </div>
          </div>
          <div class="mt-4 grid gap-x-4 gap-y-4 lg:grid-cols-3">
            <v-select
              v-model="form.status"
              label="Статус"
              :items="statusItems"
              variant="outlined"
              density="comfortable"
              hide-details
              bg-color="surface"
            />
            <v-text-field
              v-model="form.contactEmail"
              label="Email"
              type="email"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
            <PhoneInput
              v-model="form.contactPhone"
              label="Телефон"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
          </div>
        </section>

        <section
          v-for="(tourist, index) in form.tourists"
          :key="tourist.id"
          class="rounded-3xl border-0 border-l-4 border-solid border-md3-primary bg-md3-surfaceContainerLow px-6 py-6 lg:col-span-2"
        >
          <p class="m-0 text-sm text-md3-onSurfaceVariant">{{ touristTitle(tourist, index) }}</p>
          <h2 class="mb-0 mt-1 text-lg font-semibold leading-tight text-md3-onSurface">
            {{
              personName([tourist.lastName, tourist.firstName, tourist.middleName]) ||
              'Имя не заполнено'
            }}
          </h2>
          <p class="mb-0 mt-1 text-sm text-md3-onSurfaceVariant">
            {{
              personName([tourist.lastNameLat, tourist.firstNameLat, tourist.middleNameLat]) ||
              'Латиница не заполнена'
            }}
          </p>

          <h3 class="mb-0 mt-6 text-sm font-semibold text-md3-onSurface">Имя</h3>
          <div class="mt-3 grid gap-x-4 lg:grid-cols-3">
            <v-text-field
              v-model="tourist.lastName"
              label="Фамилия"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
            <v-text-field
              v-model="tourist.firstName"
              label="Имя"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
            <v-text-field
              v-model="tourist.middleName"
              label="Отчество"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
          </div>

          <h3 class="mb-0 mt-2 text-sm font-semibold text-md3-onSurface">Латиница</h3>
          <div class="mt-3 grid gap-x-4 lg:grid-cols-3">
            <v-text-field
              v-model="tourist.lastNameLat"
              label="Фамилия латиницей"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
            <v-text-field
              v-model="tourist.firstNameLat"
              label="Имя латиницей"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
            <v-text-field
              v-model="tourist.middleNameLat"
              label="Отчество латиницей"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
          </div>

          <h3 class="mb-0 mt-2 text-sm font-semibold text-md3-onSurface">Документ</h3>
          <div class="mt-3 grid gap-x-4 lg:grid-cols-3">
            <v-text-field
              v-model="tourist.birthday"
              label="Дата рождения"
              type="date"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
            <v-select
              v-model="tourist.gender"
              label="Пол"
              :items="genderItems"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
            <v-select
              v-model="tourist.documentType"
              label="Документ"
              :items="documentItems"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
            <v-text-field
              v-model="tourist.documentNumber"
              label="Номер документа"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
            <v-text-field
              v-model="tourist.documentIssuedAt"
              label="Дата выдачи"
              type="date"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
            <v-text-field
              v-model="tourist.documentCountry"
              label="Страна документа"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
            />
            <PhoneInput
              v-model="tourist.phone"
              label="Телефон"
              variant="outlined"
              density="comfortable"
              bg-color="surface"
              class="lg:col-span-3 lg:max-w-sm"
            />
          </div>
        </section>

        <div class="flex flex-wrap items-center gap-4 lg:col-span-2">
          <v-btn color="primary" type="submit" size="large" :loading="saving">Сохранить</v-btn>
          <v-alert v-if="saveError" class="m-0" type="error" variant="tonal" :text="saveError" />
        </div>
      </form>

      <UserSearchDialog v-model:is-open="userSearchOpen" @on-user-select="applyUser" />
    </template>
  </div>
</template>
