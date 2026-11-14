<script setup lang="ts">
  import type { IListingItemResponse } from '#shared/types/response/listing.response';
  import {
    mdiCalendar,
    mdiChevronLeft,
    mdiChevronRight,
    mdiCircleSmall,
    mdiHeart,
    mdiHeartOutline,
    mdiMapMarker,
    mdiScoreboard,
  } from '@mdi/js';
  import { format } from 'date-fns';
  import useFavorites from '~/common/stores/useFavorites';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { formatDays } from '#shared/utils/wordForms';
  import { useBookingData } from '~/common/stores/useBookingData';

  const {
    listing,
    target = 'catalog',
    modal = false,
  } = defineProps<{
    listing: IListingItemResponse;
    modal?: boolean;
    openBlank?: boolean;
    target?: 'lk' | 'catalog';
  }>();

  defineOptions({ inheritAttrs: false });
  const { isMobileOrTablet } = useDevice();

  const authUser = useAuthUser();

  const { addToFavorites, removeFromFavorites, favoriteListingIDs } = useFavorites();
  const { bookingDates, peopleCount } = storeToRefs(useBookingData());

  const inFavorite = computed(() => {
    return listing.id ? favoriteListingIDs.value.includes(listing.id) : false;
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
        // Add children's ages to the query
        params.childrenAges.forEach((age, index) => {
          if (age !== null) {
            query.append(`childrenAges`, age.toString());
          }
        });
      }
    }
    return query.toString();
  }

  const listingLink = computed(() => {
    const { from: checkIn, to: checkOut } = bookingDates.value;
    const queryString = createQueryParams({
      checkIn: checkIn ? format(new Date(checkIn), 'yyyy-MM-dd') : null,
      checkOut: checkOut ? format(new Date(checkOut), 'yyyy-MM-dd') : null,
      adults: peopleCount.value.adults,
      children: peopleCount.value.children,
      childrenAges: peopleCount.value.childrenAges,
    });
    if (listing.sourceType === 'ALEAN') {
      return `/hotel/${listing.CID}${queryString ? `?${queryString}` : ''}`;
    }

    // Убираем слеш перед параметрами и добавляем "?" только если есть параметры
    return `/listing/${listing.id}${queryString ? `?${queryString}` : ''}`;
  });

  const seaDistance = computed(() => {
    if (listing.seaDistance) {
      return `${listing.seaDistance} м до моря`;
    }
    if (listing.distanceList) {
      const seaItem = listing.distanceList.find((i) => i.Name.toLowerCase().includes('мор'));
      if (seaItem) {
        return `${seaItem.Distance} м до моря`;
      }
    }
    return '';
  });

  const dailyPriceLabel = computed(() => {
    if (listing.calculatedPrices?.dailyPrice != null) {
      const prefix = listing.isHotelType ? 'от ' : '';
      return `${prefix}${listing.calculatedPrices.dailyPrice.toLocaleString('ru-RU')} ₽`;
    }

    if (listing.minPrice) {
      return `от ${listing.minPrice.toLocaleString('ru-RU')} ₽`;
    }

    return '';
  });
</script>

<template>
  <article class="w-full text-md3-onSurface" v-bind="$attrs" itemscope>
    <div class="listing__photos">
      <v-icon-btn
        :icon="inFavorite ? mdiHeart : mdiHeartOutline"
        aria-label="like"
        size="30px"
        density="comfortable"
        class="listing__favorite"
        @click="
          listing.id
            ? inFavorite
              ? removeFromFavorites(listing.id)
              : addToFavorites(listing.id)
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
        <v-carousel-item v-for="(photo, index) in listing.photos" :key="`${photo}-${index}`">
          <NuxtLink
            :to="listingLink"
            class="block h-full"
            :target="openBlank ? '_blank' : null"
            :rel="!listing.isHotelType ? 'nofollow' : null"
            @click.stop
          >
            <img
              :src="photo"
              :alt="listing.title"
              class="listing__img"
              loading="lazy"
              itemprop="image"
            />
          </NuxtLink>
        </v-carousel-item>
      </v-carousel>

      <v-slide-group v-else class="listing__slides">
        <NuxtLink
          v-for="(photo, index) in listing.photos"
          :key="`${photo}-${index}`"
          :to="listingLink"
          class="listing__slide"
          :target="openBlank ? '_blank' : null"
          :rel="!listing.isHotelType ? 'nofollow' : null"
          @click.stop
        >
          <img
            :src="photo"
            :alt="listing.title"
            class="listing__img"
            loading="lazy"
            itemprop="image"
          />
        </NuxtLink>
      </v-slide-group>
    </div>

    <div class="mt-3">
      <div v-if="target === 'lk'" class="mb-2">
        <v-chip v-if="!listing.validated" variant="flat" color="tertiary">
          Ожидает проверки
        </v-chip>
        <v-chip v-else variant="flat" color="success"> Объект размещен </v-chip>
      </div>

      <NuxtLink
        :to="listingLink"
        :target="openBlank ? '_blank' : null"
        :rel="!listing.isHotelType ? 'nofollow' : null"
      >
        <h3 class="mb-2 overflow-hidden text-ellipsis whitespace-nowrap text-[18px] font-semibold">
          {{ listing.title }}
        </h3>
      </NuxtLink>

      <div class="-ml-1 mb-3 mt-1 flex items-center gap-1 text-sm text-md3-secondary">
        <v-icon color="primary" :icon="mdiMapMarker"></v-icon>
        <div>{{ listing.city }}{{ seaDistance ? `, ${seaDistance}` : '' }}</div>
      </div>

      <div class="mb-2">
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
        <p v-if="listing.calculatedPrices" class="mt-1 text-sm text-md3-onSurfaceVariant">
          {{ formatDays(listing.calculatedPrices.nightsCount) }}:
          <span itemprop="priceRange" class="font-semibold text-md3-onSurface">
            {{ listing.isHotelType ? 'от ' : ''
            }}{{ listing.calculatedPrices.totalPrice?.toLocaleString('ru-RU') }} ₽
          </span>
        </p>
      </div>

      <div v-if="authUser && authUser.role === 'ADMIN'">
        <div class="flex flex-wrap gap-2">
          <v-chip :color="listing.sourceType === 'ALEAN' ? 'red' : 'green'" class="text-sm">
            {{ listing.sourceType === 'ALEAN' ? 'Алеан' : 'Наш' }}
          </v-chip>
          <v-chip
            v-if="'score' in listing"
            :prepend-icon="mdiScoreboard"
            class="text-sm text-gray-700"
          >
            {{ (listing as any).score }}
          </v-chip>
          <v-chip :prepend-icon="mdiCalendar" class="text-sm text-gray-700">
            {{
              new Date(listing.createdAt).toLocaleDateString('ru-RU', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            }}
          </v-chip>
          <v-chip
            v-if="listing.calculatedPrices && !listing.calculatedPrices.hasPricePeriods"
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

    // iOS Safari grows a flex child inside overflow-x and keeps adding
    // scrollable space to the left. Size the track to its content instead.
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
    width: calc(var(--listing-slide-height) * 5 / 3);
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
