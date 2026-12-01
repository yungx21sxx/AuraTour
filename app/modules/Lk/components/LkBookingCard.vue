<script setup lang="ts">
    import { parsePhoneNumberFromString } from 'libphonenumber-js';
    import { beautifyDates, getStatusColor, getStatusText } from '~/modules/Admin/Booking/utils';

  interface LkBookingListing {
    CID: string | null;
    id: number | null;
    photo: string | null;
    city: string | null;
    address: string | null;
    title: string | null;
  }

  interface LkBookingManager {
    name: string;
    surname: string | null;
    phone: string | null;
    avatar: string | null;
    telegram: string | null;
  }

  export interface LkBookingCardItem {
    id: number;
    status: string;
    sourceType?: string | null;
    checkIn: string;
    checkOut: string;
    nightsCount: number;
    adults: number;
    childrens: number;
    createdAt: string;
    bonusApplied: boolean | null;
    bonusAppliedCount: number | null;
    totalPrice: number;
    totalPriceWithBonus: number | null;
    prepay: number;
    prepayWithBonus: number | null;
    room: { name: string } | null;
    listing: LkBookingListing;
    managedBy: LkBookingManager | null;
  }

  const { booking } = defineProps<{
    booking: LkBookingCardItem;
  }>();

  const priceFormatter = new Intl.NumberFormat('ru-RU');
  const photoFailed = ref(false);

  watch(
    () => booking.listing.photo,
    () => {
      photoFailed.value = false;
    },
  );

  const createdDate = computed(() =>
    new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: '2-digit',
    }).format(new Date(booking.createdAt)),
  );

  const statusText = computed(() => getStatusText(booking.status));
  const statusColorName = computed(() => getStatusColor(booking.status));
  const statusColor = computed(() => {
    const colors: Record<string, 'success' | 'error' | 'info' | 'warning' | 'neutral'> = {
      green: 'success',
      red: 'error',
      blue: 'info',
      orange: 'warning',
      grey: 'neutral',
    };
    return colors[statusColorName.value] ?? 'neutral';
  });
  const statusAccent = computed(
    () =>
      ({
        orange: 'bg-amber-400',
        green: 'bg-emerald-400',
        red: 'bg-rose-400',
        blue: 'bg-sky-400',
        secondary: 'bg-violet-400',
        grey: 'bg-slate-300',
      })[statusColorName.value],
  );

  const placeLabel = computed(() =>
    [booking.listing.city, booking.listing.address].filter(Boolean).join(', '),
  );

  const guestsLabel = computed(() => {
    const parts = [`${booking.adults} взрослых`];
    if (booking.childrens > 0) parts.push(`${booking.childrens} детей`);
    return parts.join(', ');
  });

  const chargedTotal = computed(() =>
    booking.bonusApplied ? booking.totalPriceWithBonus || 0 : booking.totalPrice,
  );
  const chargedPrepay = computed(() =>
    booking.bonusApplied ? booking.prepayWithBonus || 0 : booking.prepay,
  );

  const managerName = computed(() =>
    [booking.managedBy?.name, booking.managedBy?.surname].filter(Boolean).join(' '),
  );
  const managerInitial = computed(() => managerName.value.charAt(0).toUpperCase());

  const managerPhone = computed(() => {
    const phone = booking.managedBy?.phone;
    if (!phone) return '';
    try {
      return parsePhoneNumberFromString(phone)?.formatNational() || phone;
    } catch {
      return phone;
    }
  });

  const phoneHref = computed(() => {
    const phone = booking.managedBy?.phone?.replace(/[^\d+]/g, '');
    return phone ? `tel:${phone}` : undefined;
  });

  const whatsHref = computed(() => {
    const phone = booking.managedBy?.phone;
    if (!phone) return undefined;
    const title = booking.listing.title || 'бронирование';
    const page = booking.listing.id
      ? ` https://aura-tour-abkhazia.ru/listing/${booking.listing.id}`
      : '';
    return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(
      `Здравствуйте! Хочу уточнить бронирование «${title}».${page}`,
    )}`;
  });

  const telegramHref = computed(() =>
    booking.managedBy?.telegram
      ? `https://t.me/${String(booking.managedBy.telegram).replace(/^@/, '')}`
      : undefined,
  );

  const listingHref = computed(() => {
    if (booking.listing.CID) return `/hotel/${booking.listing.CID}`;
    if (booking.listing.id) return `/listing/${booking.listing.id}`;
    return undefined;
  });

  function money(value: number) {
    return `${priceFormatter.format(value)} ₽`;
  }
</script>

<template>
  <article
    class="relative flex h-full min-w-0 flex-col overflow-hidden rounded-2xl border border-solid border-slate-200 bg-white p-4 text-slate-900 sm:p-5"
  >
    <span class="absolute inset-x-0 top-0 h-1" :class="statusAccent" aria-hidden="true" />

    <div class="mb-4 flex flex-wrap items-center justify-between gap-2">
      <span class="flex items-center gap-2 text-xs font-medium">
        <span class="rounded-md bg-slate-100 px-2 py-1 text-slate-600">№{{ booking.id }}</span>
        <span class="text-primary-700">{{
          booking.sourceType === 'ALEAN' ? 'Алеан' : 'Наш объект'
        }}</span>
      </span>
      <UBadge :color="statusColor" variant="soft" size="sm">
        {{ statusText }}
      </UBadge>
    </div>

    <div class="flex items-start gap-3">
      <img
        v-if="booking.listing.photo && !photoFailed"
        :src="booking.listing.photo"
        alt=""
        width="56"
        height="56"
        loading="lazy"
        class="h-14 w-14 shrink-0 rounded-xl object-cover"
        @error="photoFailed = true"
      />
      <span
        v-else
        class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-400"
        aria-hidden="true"
      >
        <UIcon name="i-lucide-building" class="size-6" />
      </span>
      <div class="min-w-0">
        <h2 class="m-0 line-clamp-2 text-lg font-semibold leading-6">
          {{ booking.listing.title }}
        </h2>
        <p v-if="booking.room?.name" class="m-0 mt-1 text-sm font-medium leading-5">
          {{ booking.room.name }}
        </p>
        <p
          v-if="placeLabel"
          class="m-0 mt-2 flex items-center gap-1 text-xs leading-4 text-slate-500"
        >
          <UIcon name="i-lucide-map-pin" class="size-[15px]" />
          <span class="line-clamp-2">{{ placeLabel }}</span>
        </p>
      </div>
    </div>

    <p
      class="m-0 mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl bg-slate-50 px-3 py-2.5 text-sm leading-5"
    >
      <UIcon name="i-lucide-calendar" class="size-[18px] text-primary-700" />
      <span>{{ beautifyDates(booking.checkIn) }} – {{ beautifyDates(booking.checkOut) }}</span>
      <span class="text-slate-500">· {{ booking.nightsCount }} ночей</span>
    </p>

    <p class="m-0 mt-3 flex items-center gap-2 text-sm text-slate-600">
      <UIcon name="i-lucide-user" class="size-[18px] shrink-0 text-slate-400" />
      <span>{{ guestsLabel }}</span>
    </p>
    <p class="m-0 mb-4 mt-2 flex items-center gap-2 text-xs text-slate-500">
      <UIcon name="i-lucide-clock" class="size-4 shrink-0 text-slate-400" />
      <span
        >Создано <time :datetime="booking.createdAt">{{ createdDate }}</time></span
      >
    </p>

    <div class="mt-auto border-0 border-t border-solid border-slate-100 pt-4">
      <p class="m-0 text-xl font-semibold tracking-tight">{{ money(chargedTotal) }}</p>
      <p class="m-0 mt-1 text-xs text-slate-500">
        Предоплата {{ money(chargedPrepay) }}
        <template v-if="booking.bonusApplied">
          · списано {{ booking.bonusAppliedCount || 0 }} бонусов
        </template>
      </p>
    </div>

    <div class="mt-4 border-0 border-t border-solid border-slate-100 pt-4">
      <template v-if="booking.managedBy && managerName">
        <div class="flex items-center gap-3">
          <UAvatar v-if="booking.managedBy.avatar" class="size-10">
            <img
              :alt="managerName"
              :src="booking.managedBy.avatar"
              class="h-full w-full object-cover"
            />
          </UAvatar>
          <span
            v-else
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-700 text-sm font-semibold text-white"
            aria-hidden="true"
          >
            {{ managerInitial }}
          </span>
          <div class="min-w-0">
            <p class="m-0 text-sm font-semibold leading-5 text-secondary-900">
              {{ managerName }}
            </p>
            <a
              v-if="phoneHref"
              :href="phoneHref"
              class="mt-0.5 inline-flex items-center gap-1 text-sm text-slate-600 underline-offset-2 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-700"
            >
              <UIcon name="i-lucide-phone" class="size-4" />
              {{ managerPhone }}
            </a>
            <p v-else class="m-0 mt-0.5 text-sm text-slate-500">Телефон не указан</p>
          </div>
        </div>
        <div class="mt-3 flex flex-wrap gap-2">
          <UButton
            v-if="whatsHref"
            :href="whatsHref"
            target="_blank"
            rel="noopener noreferrer"
            size="sm"
            variant="solid"
            color="primary"
          >
            <template #leading>
              <UIcon name="i-lucide-message-circle" class="size-[18px]" />
            </template>
            WhatsApp
          </UButton>
          <UButton
            v-if="telegramHref"
            :href="telegramHref"
            target="_blank"
            rel="noopener noreferrer"
            size="sm"
            variant="outline"
            color="primary"
          >
            <template #leading>
              <UIcon name="i-lucide-message-square" class="size-[18px]" />
            </template>
            Telegram
          </UButton>
          <UButton v-if="listingHref" :href="listingHref" size="sm" variant="ghost" color="primary">
            Объект
          </UButton>
        </div>
      </template>
      <div v-else class="flex flex-wrap items-center justify-between gap-3">
        <p class="m-0 text-sm text-slate-500">Менеджер ещё не назначен</p>
        <UButton v-if="listingHref" :href="listingHref" size="sm" variant="ghost" color="primary">
          Объект
        </UButton>
      </div>
    </div>
  </article>
</template>
