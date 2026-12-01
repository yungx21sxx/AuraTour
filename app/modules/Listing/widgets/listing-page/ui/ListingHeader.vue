<script setup lang="ts">
  import {
    mdiClock,
    mdiHeart,
    mdiHeartOutline,
    mdiMapMarkerOutline,
    mdiShareVariant,
    mdiStar,
    mdiWaves,
  } from '@mdi/js';
  import { formatStayQuery } from '#shared/booking/stayQuery';
  import useFavorites from '~/common/stores/useFavorites';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { useListingPageContext } from '~/modules/Listing/features/listing-session';
  import AncorsMenu from '~/modules/Listing/widgets/listing-page/ui/Menu/AncorsMenu.vue';

  const route = useRoute();
  const { document, stay: booking, availability } = useListingPageContext();
  const listing = computed(() =>
    document.value?.source === 'MANUAL' ? document.value.listing : null,
  );
  const aleanListing = computed(() =>
    document.value?.source === 'ALEAN' ? document.value.listing : null,
  );
  const listingSourceType = computed(() => document.value?.source ?? 'MANUAL');
  const mainListingData = computed(() => document.value?.listing ?? null);
  const { addToFavorites, removeFromFavorites, favoriteListingIDs } = useFavorites();
  const headerListingId = computed((): number | null => {
    return mainListingData.value?.id ?? null;
  });
  const inFavorite = computed(() => {
    return (
      headerListingId.value !== null && favoriteListingIDs.value.includes(headerListingId.value)
    );
  });

  const authUser = useAuthUser();

  const { isMobile } = useDevice();

  function catalogQuery(extra: Record<string, string | undefined> = {}) {
    const params = new URLSearchParams();
    const stayQuery = formatStayQuery(booking.value);

    params.set('adults', String(stayQuery.adults));
    params.set('children', String(stayQuery.children));

    if (stayQuery.checkIn) {
      params.set('checkIn', String(stayQuery.checkIn));
    }

    if (stayQuery.checkOut) {
      params.set('checkOut', String(stayQuery.checkOut));
    }

    for (const age of stayQuery.childrenAges) {
      params.append('childrenAges', String(age));
    }

    for (const [key, value] of Object.entries(extra)) {
      if (value) {
        params.set(key, value);
      }
    }

    const query = params.toString();

    return query ? `?${query}` : '';
  }

  const breadcrumbs = computed(() => {
    const citySlug =
      listingSourceType.value === 'ALEAN'
        ? aleanListing.value?.city?.slug
        : listing.value?.city?.slug;
    const cityName =
      listingSourceType.value === 'ALEAN'
        ? aleanListing.value?.city?.name
        : listing.value?.city?.name;
    const isTourMode = availability.mode.value === 'tour';
    const departCityCid =
      typeof route.query.departCityCid === 'string' ? route.query.departCityCid.trim() : '';

    if (isTourMode) {
      const tourQuery = {
        departCityCid: departCityCid || undefined,
      };

      if (!citySlug || !cityName) {
        return [
          {
            title: 'Туры',
            disabled: false,
            href: `/search/tours${catalogQuery(tourQuery)}`,
          },
        ];
      }

      return [
        {
          title: 'Туры',
          disabled: false,
          href: `/search/tours${catalogQuery(tourQuery)}`,
        },
        {
          title: cityName,
          disabled: false,
          href: `/search/tours${catalogQuery({ ...tourQuery, citySlug })}`,
        },
      ];
    }

    if (!citySlug || !cityName) {
      return [
        {
          title: 'Поиск',
          disabled: false,
          href: `/search${catalogQuery()}`,
        },
      ];
    }

    return [
      {
        title: 'Поиск',
        disabled: false,
        href: `/search${catalogQuery()}`,
      },
      {
        title: cityName,
        disabled: false,
        href: `/search/city/${citySlug}${catalogQuery()}`,
      },
    ];
  });

  const listingLink = computed(() => {
    if (!mainListingData.value) {
      return '';
    }

    return listingSourceType.value === 'MANUAL'
      ? `https://aura-tour-abkhazia.ru/listing/${mainListingData.value.id}`
      : `https://aura-tour-abkhazia.ru/hotel/${mainListingData.value.CID ?? ''}`;
  });

  async function copyToClipboard() {
    if (!listingLink.value) {
      return;
    }

    try {
      await navigator.clipboard.writeText(listingLink.value);
      alert('Ссылка скопирована в буфер обмена');
    } catch (err) {
      console.error('Ошибка при копировании: ', err);
    }
  }

  const headerData = computed(() => {
    const isManual = listingSourceType.value === 'MANUAL';
    return {
      id: isManual ? listing.value?.id : aleanListing.value?.id,
      title: isManual ? listing.value?.title : aleanListing.value?.HotelName,
      cityName: isManual
        ? (listing.value?.city?.name ?? '')
        : (aleanListing.value?.city?.name ?? ''),
      address: isManual ? (listing.value?.address ?? '') : (aleanListing.value?.address ?? ''),
      createdAt: isManual ? listing.value?.createdAt : aleanListing.value?.createdAt,
    };
  });
  const ratingValue = computed(() => {
    if (listingSourceType.value === 'ALEAN') {
      return aleanListing.value?.reviewCount ? (aleanListing.value.averageRating ?? null) : null;
    }

    return listing.value?.averageRating ?? null;
  });
  const ratingLabel = computed(() => {
    if (ratingValue.value == null) {
      return '';
    }

    return ratingValue.value.toLocaleString('ru-RU', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  });
  const showRating = computed(() => ratingValue.value != null);
  const formattedCreatedAt = computed(() => {
    if (!headerData.value.createdAt) {
      return '';
    }

    return new Date(headerData.value.createdAt).toLocaleDateString('ru-RU', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  });

  function addCurrentListingToFavorites() {
    if (headerListingId.value === null) {
      return;
    }

    addToFavorites(headerListingId.value);
  }

  function removeCurrentListingFromFavorites() {
    if (headerListingId.value === null) {
      return;
    }

    removeFromFavorites(headerListingId.value);
  }

  const seaDistance = computed(() => {
    const isManual = listingSourceType.value === 'MANUAL';

    if (isManual && listing.value?.seaDistance) {
      return `${listing.value.seaDistance} м до моря`;
    } else if (!isManual && aleanListing.value?.DistanceList) {
      const seaItem = aleanListing.value.DistanceList.find((i) =>
        i.Name.toLowerCase().includes('мор'),
      );
      if (seaItem) {
        return `${seaItem.Distance} м до моря`;
      }
    }
    return null;
  });
</script>

<template>
  <header class="mt-10 mb-0 md:mb-4">
    <!-- top row -->
    <div class="flex items-start justify-between gap-4 mb-2">
      <div class="flex flex-wrap items-center gap-4 md:gap-3">
        <v-breadcrumbs
          class="text-sm md:text-base text-md3-on-surfaceVariant -ml-0.5"
          :items="breadcrumbs"
        />
      </div>

      <span
        v-show="!isMobile"
        class="text-sm md:text-base text-md3-on-surfaceVariant whitespace-nowrap"
      >
        Объект №{{ headerData.id }}
      </span>
    </div>

    <!-- title -->
    <div class="mt-6 mb-6 md:mb-4 flex items-start justify-between gap-3">
      <h1
        class="min-w-0 text-2xl md:text-3xl lg:text-[34px] font-semibold text-md3-primary leading-tight"
      >
        {{ headerData.title }}
      </h1>
      <a
        v-if="showRating"
        href="#reviews"
        class="mt-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-md3-primaryContainer px-3 py-1.5 text-md3-onPrimaryContainer no-underline"
      >
        <v-icon :icon="mdiStar" size="18" />
        <span class="text-base font-semibold leading-none">{{ ratingLabel }}</span>
      </a>
    </div>

    <!-- creation date -->
    <v-chip
      v-if="authUser && authUser.role === 'ADMIN' && headerData.createdAt"
      class="mb-4"
      color="tertiary"
      variant="flat"
      :prepend-icon="mdiClock"
    >
      Дата создания:
      {{ formattedCreatedAt }}
    </v-chip>

    <!-- location block -->
    <div
      class="flex flex-col md:flex-row md:items-center gap-3 md:gap-4 text-sm md:text-base text-md3-onSurfaceVariant"
    >
      <!-- address -->
      <div class="flex items-center gap-2 min-w-0">
        <v-icon :icon="mdiMapMarkerOutline" size="20" />

        <span>
          <template v-if="listingSourceType === 'MANUAL'">
            {{ headerData.cityName }}, {{ headerData.address }}
          </template>
          <template v-else>
            {{ headerData.address }}
          </template>
        </span>
      </div>

      <!-- sea distance -->
      <div v-if="seaDistance" class="flex items-center gap-2">
        <v-icon :icon="mdiWaves" size="20" />
        <span>{{ seaDistance }}</span>
      </div>

      <!-- mobile actions -->
      <div v-if="isMobile" class="flex flex-wrap items-center gap-2 mt-3 -ml-3">
        <v-btn
          v-if="!inFavorite"
          variant="text"
          :prepend-icon="mdiHeartOutline"
          :disabled="headerListingId === null"
          @click="addCurrentListingToFavorites"
        >
          Сохранить
        </v-btn>

        <v-btn
          v-else
          variant="text"
          :prepend-icon="mdiHeart"
          :disabled="headerListingId === null"
          @click="removeCurrentListingFromFavorites"
        >
          Сохранено
        </v-btn>

        <v-menu>
          <template #activator="{ props }">
            <v-btn v-bind="props" variant="text" :prepend-icon="mdiShareVariant">
              Поделиться
            </v-btn>
          </template>

          <v-list>
            <v-list-item>
              <v-btn @click="copyToClipboard"> Скопировать ссылку </v-btn>
            </v-list-item>
          </v-list>
        </v-menu>
      </div>
    </div>

    <!-- anchors nav -->
    <AncorsMenu class="mt-4 md:mt-5" />
  </header>
</template>

<style scoped lang="scss">
  .header {
    &__title {
      font-size: 34px;
      font-weight: 500;
      margin-bottom: 16px;
    }

    &__nav {
      margin-bottom: -20px;
    }

    &__location {
      display: flex;
      gap: 16px;

      &-item {
        display: flex;
        gap: 8px;
        align-items: center;
        @apply text-md3-onSurfaceVariant;
      }
    }

    &__top {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    &__city {
      margin-top: 8px;
      margin-bottom: 16px;
    }
    @media screen and (max-width: 630px) {
      padding-top: 8px !important;
      padding-bottom: 24px !important;
      &__title {
        margin-top: 16px;
        margin-bottom: 24px;
        font-weight: 500;
        font-size: 30px;
      }

      &__location {
        flex-direction: column;
      }
    }
  }
</style>
