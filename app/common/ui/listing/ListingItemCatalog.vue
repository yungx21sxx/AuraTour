<script setup lang="ts">
  import type { IListingItemResponse } from '#shared/types/response/listing.response';
  import {
    mdiArrowRight,
    mdiCalendar,
    mdiChevronLeft,
    mdiChevronRight,
    mdiHeart,
    mdiHeartOutline,
    mdiMapMarker,
    mdiScoreboard,
  } from '@mdi/js';
  import { format } from 'date-fns';
  import useFavorites from '~/common/stores/useFavorites';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import { useBookingData } from '~/modules/Booking';
  import { formatDays } from '~/common/lib/wordForms';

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
</script>

<template>
  <article class="w-full rounded-lg overflow-hidden" v-bind="$attrs" itemscope color="#fff">
    <v-carousel hide-delimiter-background hide-delimiters class="listing__carousel" height="190px">
      <v-icon-btn
        :icon="inFavorite ? mdiHeart : mdiHeartOutline"
        aria-label="like"
        density="comfortable"
        class="carousel__btn"
        @click="
          listing.id
            ? inFavorite
              ? removeFromFavorites(listing.id)
              : addToFavorites(listing.id)
            : undefined
        "
      ></v-icon-btn>
      <template #prev="{ props }">
        <v-icon-btn
          size="30px"
          color="white"
          :icon="mdiChevronLeft"
          class="carousel__nav carousel__nav_prev"
          @click="props.onClick"
        ></v-icon-btn>
      </template>
      <template #next="{ props }">
        <v-icon-btn
          size="30px"
          color="white"
          :icon="mdiChevronRight"
          class="carousel__nav carousel__nav_next"
          @click="props.onClick"
        ></v-icon-btn>
      </template>

      <v-carousel-item v-for="photo in listing.photos" :key="photo">
        <NuxtLink
          :to="listingLink"
          class="block h-full"
          :target="openBlank ? '_blank' : null"
          :rel="!listing.isHotelType ? 'nofollow' : null"
          @click.stop
        >
          <img
            :src="photo"
            style="object-fit: cover"
            :alt="listing.title"
            class="carousel__img"
            loading="lazy"
            itemprop="image"
          />
        </NuxtLink>
      </v-carousel-item>
    </v-carousel>

    <div class="md:mt-4 mt-3 px-1 flex flex-col">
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
        <h3
          class="md:text-[20px] text-[18px] font-semibold text-md3-onSurfaceVariant mb-2 truncate"
        >
          {{ listing.title }}
        </h3>
      </NuxtLink>
      <div>
        <div class="flex mt-1 items-center gap-1 text-sm text-md3-secondary -ml-1">
          <v-icon color="primary" :icon="mdiMapMarker"></v-icon>
          <div>{{ listing.city }}, {{ seaDistance }}</div>
        </div>
      </div>
      <div v-if="authUser && authUser.role === 'ADMIN'">
        <v-chip-group class="mt-2">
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
        </v-chip-group>
        <v-chip
          v-if="listing.calculatedPrices && !listing.calculatedPrices.hasPricePeriods"
          variant="flat"
          color="blue"
          class="text-white text-sm"
        >
          Без периодов цен
        </v-chip>
      </div>

      <div class="flex justify-between items-center pb-2 md:mt-4 mt-3">
        <div>
          <div v-if="listing.calculatedPrices">
            <div class="md:text-lg text-base text-md3-primary">
              <span itemprop="price" class="font-semibold">
                {{ listing.isHotelType ? 'от ' : '' }}
                {{ listing.calculatedPrices.dailyPrice?.toLocaleString('ru-RU') }} ₽
              </span>
              <span class="text-sm text-md3-onSurfaceVariant">за ночь</span>
            </div>
            <p class="text-sm text-md3-onSurface mt-1">
              <span class="text-sm text-md3-onSurfaceVariant"
                >{{ formatDays(listing.calculatedPrices.nightsCount) }}:
              </span>
              <span itemprop="priceRange">
                {{ listing.isHotelType ? 'от ' : '' }}
                {{ listing.calculatedPrices.totalPrice?.toLocaleString('ru-RU') }} ₽
              </span>
            </p>
          </div>
          <div v-else>
            <div v-if="listing.minPrice" class="text-lg text-md3-primary font-semibold">
              от {{ listing.minPrice?.toLocaleString('ru-RU') }} ₽
            </div>
            <div v-else class="text-lg text-md3-primary font-semibold">
              По запросу
            </div>
            <div class="text-sm text-md3-onSurfaceVariant">за ночь</div>
          </div>
        </div>
        <v-btn
          :append-icon="mdiArrowRight"
          :rel="!listing.isHotelType ? 'nofollow' : null"
          :to="listingLink"
          density="compact"
          class="ml-4"
          :target="openBlank ? '_blank' : null"
          variant="tonal"
        >
          Подробнее
        </v-btn>
      </div>
    </div>
  </article>
</template>

<style scoped lang="scss">
  .carousel__btn {
    position: absolute;
    z-index: 2;
    height: 40px;
    width: 40px;
    right: 8px;
    top: 8px;
  }

  .carousel__reviews {
    position: absolute;
    z-index: 2;
    left: 8px;
    top: 8px;
  }

  .carousel__nav {
    opacity: 1;
    transition: opacity 0.2s ease;
  }

  .carousel__link {
    display: block;
    height: 100%;
  }

  .carousel__img {
    height: 100%;
    width: 100%;
    object-fit: cover;
    object-position: center;
  }

  .listing__carousel {
    height: 190px !important;
    border-radius: 16px;

    @media screen and (max-width: 700px) {
      height: 170px !important;
    }
  }
</style>
