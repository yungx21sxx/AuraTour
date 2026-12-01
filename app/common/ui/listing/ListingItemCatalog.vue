<script setup lang="ts">
  import type {
    IListingItemResponse,
    ITourCatalogItemResponse,
  } from '#shared/types/response/listing.response';
  import {
    mdiAirplane,
    mdiBedOutline,
    mdiCalendar,
    mdiCarOutline,
    mdiChevronLeft,
    mdiChevronRight,
    mdiCircleSmall,
    mdiHeart,
    mdiHeartOutline,
    mdiMapMarker,
    mdiScoreboard,
    mdiStar,
  } from '@mdi/js';
  import { format } from 'date-fns';
  import { storeToRefs } from 'pinia';
  import useFavorites from '~/common/stores/useFavorites';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { formatDays } from '#shared/utils/wordForms';
  import { useBookingData } from '~/common/stores/useBookingData';
  import type { CatalogKind } from '~/modules/Search/stores/useSearchStore';

  const props = withDefaults(
    defineProps<{
      catalogKind?: CatalogKind;
      listing?: IListingItemResponse;
      tour?: ITourCatalogItemResponse;
      modal?: boolean;
      openBlank?: boolean;
      target?: 'lk' | 'catalog';
    }>(),
    {
      catalogKind: 'housing',
      modal: false,
      target: 'catalog',
    },
  );

  defineOptions({ inheritAttrs: false });
  const { isMobileOrTablet } = useDevice();

  const authUser = useAuthUser();

  const { addToFavorites, removeFromFavorites, favoriteListingIDs } = useFavorites();
  const { bookingDates, peopleCount, searchMode, selectedDepartCity } = storeToRefs(useBookingData());

  const item = computed(() => props.tour ?? props.listing);
  const isTours = computed(() => props.catalogKind === 'tours' && !!props.tour);

  const inFavorite = computed(() => {
    return item.value?.id ? favoriteListingIDs.value.includes(item.value.id) : false;
  });

  interface QueryParams {
    checkIn: string | null;
    checkOut: string | null;
    children: number;
    adults: number;
    childrenAges: (number | null)[];
  }

  function createQueryParams(params: QueryParams): string {
    const query = new URLSearchParams();

    if (params.checkIn) {
      query.append('checkIn', params.checkIn);
    }

    if (params.checkOut) {
      query.append('checkOut', params.checkOut);
    }

    const isDefaultGuests = params.adults === 2 && params.children === 0;
    if (!isDefaultGuests) {
      query.append('adults', params.adults.toString());
      if (params.children > 0 || params.adults !== 2) {
        query.append('children', params.children.toString());
        params.childrenAges.forEach((age) => {
          if (age !== null) {
            query.append('childrenAges', age.toString());
          }
        });
      }
    }

    if (searchMode.value === 'tours' && selectedDepartCity.value) {
      query.append('departCityCid', selectedDepartCity.value.cid);
    }

    return query.toString();
  }

  const listingLink = computed(() => {
    if (!item.value) return '/';

    const { from: checkIn, to: checkOut } = bookingDates.value;
    const queryString = createQueryParams({
      checkIn: checkIn ? format(new Date(checkIn), 'yyyy-MM-dd') : null,
      checkOut: checkOut ? format(new Date(checkOut), 'yyyy-MM-dd') : null,
      adults: peopleCount.value.adults,
      children: peopleCount.value.children,
      childrenAges: peopleCount.value.childrenAges,
    });
    if (item.value.sourceType === 'ALEAN') {
      return `/hotel/${item.value.CID}${queryString ? `?${queryString}` : ''}`;
    }

    return `/listing/${item.value.id}${queryString ? `?${queryString}` : ''}`;
  });

  const seaDistance = computed(() => {
    if (!item.value) return '';

    if (item.value.seaDistance) {
      return `${item.value.seaDistance} м до моря`;
    }
    if (item.value.distanceList) {
      const seaItem = item.value.distanceList.find((i) => i.Name.toLowerCase().includes('мор'));
      if (seaItem) {
        return `${seaItem.Distance} м до моря`;
      }
    }
    return '';
  });

  const dailyPriceLabel = computed(() => {
    const listing = props.listing;
    if (!listing) return '';

    if (listing.calculatedPrices?.dailyPrice != null) {
      const prefix = listing.isHotelType ? 'от ' : '';
      return `${prefix}${listing.calculatedPrices.dailyPrice.toLocaleString('ru-RU')} ₽`;
    }

    if (listing.minPrice) {
      return `от ${listing.minPrice.toLocaleString('ru-RU')} ₽`;
    }

    return '';
  });

  const tourPriceLabel = computed(() => {
    if (!props.tour) return '';
    return `от ${props.tour.packagePrice.toLocaleString('ru-RU')} ₽`;
  });

  const mealLabel = computed(() => {
    const code = props.tour?.mealCode;
    if (!code) return '';

    const labels: Record<string, string> = {
      RO: 'без питания',
      BB: 'завтрак',
      FB: 'трёхразовое',
      HB: 'полупансион',
      AI: 'всё включено',
    };

    return labels[code] ?? code;
  });

  const includeIcons = [mdiBedOutline, mdiAirplane, mdiCarOutline] as const;

  const ratingLabel = computed(() => {
    const value = item.value?.averageRating;
    if (!value) {
      return '';
    }

    return value.toLocaleString('ru-RU', {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  });
</script>

<template>
  <article v-if="item" class="w-full text-md3-onSurface" v-bind="$attrs" itemscope>
    <div class="listing__photos">
      <v-icon-btn
        :icon="inFavorite ? mdiHeart : mdiHeartOutline"
        aria-label="like"
        size="30px"
        density="comfortable"
        class="listing__favorite"
        @click="
          item.id
            ? inFavorite
              ? removeFromFavorites(item.id)
              : addToFavorites(item.id)
            : undefined
        "
      ></v-icon-btn>
      <v-carousel
        v-if="!isMobileOrTablet"
        hide-delimiter-background
        hide-delimiters
        class="listing__carousel"
        height="150"
      >
        <template #prev="{ props }">
          <v-icon-btn
            size="30px"
            color="white"
            :icon="mdiChevronLeft"
            class="listing__nav"
            @click="props.onClick"
          ></v-icon-btn>
        </template>
        <template #next="{ props }">
          <v-icon-btn
            size="30px"
            color="white"
            :icon="mdiChevronRight"
            class="listing__nav"
            @click="props.onClick"
          ></v-icon-btn>
        </template>
        <v-carousel-item v-for="(photo, index) in item.photos" :key="`${photo}-${index}`">
          <NuxtLink
            :to="listingLink"
            class="block h-full"
            :target="openBlank ? '_blank' : null"
            :rel="!item.isHotelType ? 'nofollow' : null"
            @click.stop
          >
            <img
              :src="photo"
              :alt="item.title"
              class="listing__img"
              loading="lazy"
              itemprop="image"
            />
          </NuxtLink>
        </v-carousel-item>
      </v-carousel>

      <v-slide-group v-else class="listing__slides">
        <NuxtLink
          v-for="(photo, index) in item.photos"
          :key="`${photo}-${index}`"
          :to="listingLink"
          class="listing__slide"
          :target="openBlank ? '_blank' : null"
          :rel="!item.isHotelType ? 'nofollow' : null"
          @click.stop
        >
          <img
            :src="photo"
            :alt="item.title"
            class="listing__img"
            loading="lazy"
            itemprop="image"
          />
        </NuxtLink>
      </v-slide-group>
    </div>

    <div class="mt-3">
      <div v-if="target === 'lk'" class="mb-2">
        <v-chip v-if="!item.validated" variant="flat" color="tertiary">
          Ожидает проверки
        </v-chip>
        <v-chip v-else variant="flat" color="success"> Объект размещен </v-chip>
      </div>

      <div class="mb-2 flex items-start gap-2">
        <NuxtLink
          :to="listingLink"
          class="min-w-0 flex-1"
          :target="openBlank ? '_blank' : null"
          :rel="!item.isHotelType ? 'nofollow' : null"
        >
          <h3 class="overflow-hidden text-ellipsis whitespace-nowrap text-[18px] font-semibold">
            {{ item.title }}
          </h3>
        </NuxtLink>
        <span
          v-if="ratingLabel"
          class="mt-0.5 inline-flex shrink-0 items-center gap-0.5 rounded-full bg-md3-primaryContainer px-2 py-1 text-sm font-semibold leading-none text-md3-onPrimaryContainer"
        >
          <v-icon :icon="mdiStar" size="14" />
          {{ ratingLabel }}
        </span>
      </div>

      <div class="-ml-1 mb-3 mt-1 flex items-center gap-1 text-sm text-md3-secondary">
        <v-icon color="primary" :icon="mdiMapMarker"></v-icon>
        <div>{{ item.city }}{{ seaDistance ? `, ${seaDistance}` : '' }}</div>
      </div>

      <div v-if="isTours && tour" class="mb-2">
        <div class="flex items-center justify-between gap-2">
          <div class="font-semibold text-md3-onSurfaceVariant" itemprop="price">
            {{ tourPriceLabel }}
          </div>
          <div class="flex shrink-0 items-center gap-1 text-md3-primary" aria-hidden="true">
            <v-icon v-for="icon in includeIcons" :key="icon" :icon="icon" size="18" />
          </div>
        </div>
        <p class="mt-1 text-sm text-md3-onSurfaceVariant">
          {{ formatDays(tour.nightsCount) }}
          <template v-if="mealLabel"> · {{ mealLabel }}</template>
        </p>
      </div>

      <div v-else class="mb-2">
        <div class="flex gap-0.5">
          <span
            v-if="dailyPriceLabel"
            itemprop="price"
            class="font-semibold text-md3-onSurfaceVariant"
          >
            {{ dailyPriceLabel }}
          </span>
          <span v-else class="font-semibold text-md3-onSurfaceVariant">По запросу</span>
          <template v-if="dailyPriceLabel">
            <v-icon :icon="mdiCircleSmall" color="onSurfaceVariant" />
            <span class="flex items-center font-normal leading-6 text-md3-onSurfaceVariant"
              >за ночь</span
            >
          </template>
        </div>
        <p v-if="listing?.calculatedPrices" class="mt-1 text-sm text-md3-onSurfaceVariant">
          {{ formatDays(listing.calculatedPrices.nightsCount) }}:
          <span itemprop="priceRange" class="font-semibold text-md3-onSurface">
            {{ listing.isHotelType ? 'от ' : ''
            }}{{ listing.calculatedPrices.totalPrice?.toLocaleString('ru-RU') }} ₽
          </span>
        </p>
      </div>

      <div v-if="authUser && authUser.role === 'ADMIN'">
        <div class="flex flex-wrap gap-2">
          <v-chip :color="item.sourceType === 'ALEAN' ? 'red' : 'green'" class="text-sm">
            {{ item.sourceType === 'ALEAN' ? 'Алеан' : 'Наш' }}
          </v-chip>
          <v-chip
            v-if="'score' in item"
            :prepend-icon="mdiScoreboard"
            class="text-sm text-gray-700"
          >
            {{ (item as { score?: number }).score }}
          </v-chip>
          <v-chip :prepend-icon="mdiCalendar" class="text-sm text-gray-700">
            {{
              new Date(item.createdAt).toLocaleDateString('ru-RU', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            }}
          </v-chip>
          <v-chip
            v-if="listing?.calculatedPrices && !listing.calculatedPrices.hasPricePeriods"
            variant="flat"
            color="blue"
            class="text-sm text-white"
          >
            Без периодов цен
          </v-chip>
        </div>
      </div>
    </div>
  </article>
</template>

<style scoped lang="scss">
  .listing__photos {
    position: relative;
    container-type: inline-size;
  }

  .listing__favorite {
    position: absolute;
    z-index: 2;
    right: 16px;
    top: 8px;
  }

  .listing__carousel {
    height: 170px !important;
    overflow: hidden;
    border-radius: 16px;
  }

  .listing__slides {
    --listing-slide-height: 170px;

    /* iOS Safari: size track to content, avoid extra horizontal scroll */
    :deep(.v-slide-group__container) {
      min-width: 0;
    }

    :deep(.v-slide-group__content) {
      flex: none;
      width: max-content;
    }
  }

  .listing__slide {
    flex: 0 0 auto;
    width: calc(var(--listing-slide-height) * 1.6667);
    height: var(--listing-slide-height);
    margin-right: 8px;
    overflow: hidden;
    border-radius: 16px;

    &:last-child {
      margin-right: 0;
    }
  }

  .listing__img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: center;
  }
</style>
