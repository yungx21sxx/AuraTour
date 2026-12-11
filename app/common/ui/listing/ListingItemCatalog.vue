<script setup lang="ts">
import type {
  IListingItemResponse,
  ITourCatalogItemResponse
} from '#shared/types/response/listing.response'
import type { CatalogKind } from '~/modules/Search/stores/useSearchStore'
import { format } from 'date-fns'
import { storeToRefs } from 'pinia'
import { formatDays } from '#shared/utils/wordForms'
import { useAuthUser } from '~/common/auth/useAuthUser'
import { catalogScrollY, isCatalogPath, listingFromCatalog } from '~/common/navigation/listingFromCatalog'
import { useBookingData } from '~/common/stores/useBookingData'
import useFavorites from '~/common/stores/useFavorites'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    catalogKind?: CatalogKind
    listing?: IListingItemResponse
    tour?: ITourCatalogItemResponse
    modal?: boolean
    openBlank?: boolean
    target?: 'lk' | 'catalog'
  }>(),
  {
    catalogKind: 'housing',
    modal: false,
    target: 'catalog'
  }
)

const route = useRoute()
const { isMobileOrTablet } = useDevice()

function rememberCatalogOrigin() {
  if (!isCatalogPath(route.path))
    return
  listingFromCatalog.value = true
  catalogScrollY.value = window.scrollY
}

const authUser = useAuthUser()

const { addToFavorites, removeFromFavorites, favoriteListingIDs } = useFavorites()
const { bookingDates, peopleCount, searchMode, selectedDepartCity } = storeToRefs(useBookingData())

const item = computed(() => props.tour ?? props.listing)
const isTours = computed(() => props.catalogKind === 'tours' && !!props.tour)

const inFavorite = computed(() => {
  return item.value?.id
    ? favoriteListingIDs.value.includes(item.value.id)
    : false
})

interface QueryParams {
  checkIn: string | null
  checkOut: string | null
  children: number
  adults: number
  childrenAges: (number | null)[]
}

function createQueryParams(params: QueryParams): string {
  const query = new URLSearchParams()

  if (params.checkIn) {
    query.append('checkIn', params.checkIn)
  }

  if (params.checkOut) {
    query.append('checkOut', params.checkOut)
  }

  const isDefaultGuests = params.adults === 2 && params.children === 0
  if (!isDefaultGuests) {
    query.append('adults', params.adults.toString())
    if (params.children > 0 || params.adults !== 2) {
      query.append('children', params.children.toString())
      params.childrenAges.forEach((age) => {
        if (age !== null) {
          query.append('childrenAges', age.toString())
        }
      })
    }
  }

  if (searchMode.value === 'tours' && selectedDepartCity.value) {
    query.append('departCityCid', selectedDepartCity.value.cid)
  }

  return query.toString()
}

const listingLink = computed(() => {
  if (!item.value)
    return '/'

  const { from: checkIn, to: checkOut } = bookingDates.value
  const queryString = createQueryParams({
    checkIn: checkIn
      ? format(new Date(checkIn), 'yyyy-MM-dd')
      : null,
    checkOut: checkOut
      ? format(new Date(checkOut), 'yyyy-MM-dd')
      : null,
    adults: peopleCount.value.adults,
    children: peopleCount.value.children,
    childrenAges: peopleCount.value.childrenAges
  })
  if (item.value.sourceType === 'ALEAN') {
    return `/hotel/${item.value.CID}${queryString
      ? `?${queryString}`
      : ''}`
  }

  return `/listing/${item.value.id}${queryString
    ? `?${queryString}`
    : ''}`
})

const seaDistance = computed(() => {
  if (!item.value)
    return ''

  if (item.value.seaDistance) {
    return `${item.value.seaDistance} м до моря`
  }
  if (item.value.distanceList) {
    const seaItem = item.value.distanceList.find(i => i.Name.toLowerCase().includes('мор'))
    if (seaItem) {
      return `${seaItem.Distance} м до моря`
    }
  }
  return ''
})

const dailyPriceLabel = computed(() => {
  const listing = props.listing
  if (!listing)
    return ''

  if (listing.calculatedPrices?.dailyPrice != null) {
    const prefix = listing.isHotelType ? 'от ' : ''
    return `${prefix}${listing.calculatedPrices.dailyPrice.toLocaleString('ru-RU')} ₽`
  }

  if (listing.minPrice) {
    return `от ${listing.minPrice.toLocaleString('ru-RU')} ₽`
  }

  return ''
})

const tourPriceLabel = computed(() => {
  if (!props.tour)
    return ''
  return `от ${props.tour.packagePrice.toLocaleString('ru-RU')} ₽`
})

const mealLabel = computed(() => {
  const code = props.tour?.mealCode
  if (!code)
    return ''

  const labels: Record<string, string> = {
    RO: 'без питания',
    BB: 'завтрак',
    FB: 'трёхразовое',
    HB: 'полупансион',
    AI: 'всё включено'
  }

  return labels[code] ?? code
})

const includeIcons = ['i-lucide-bed', 'i-lucide-plane', 'i-lucide-car'] as const

const ratingLabel = computed(() => {
  const value = item.value?.averageRating
  if (!value) {
    return ''
  }

  return value.toLocaleString('ru-RU', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1
  })
})

const photosCarousel = useTemplateRef<{
  emblaApi?: {
    scrollPrev: () => void
    scrollNext: () => void
  }
}>('photosCarousel')

function scrollPhotos(direction: 'prev' | 'next') {
  const api = photosCarousel.value?.emblaApi

  if (!api) {
    return
  }

  if (direction === 'prev') {
    api.scrollPrev()
    return
  }

  api.scrollNext()
}
</script>

<template>
  <article v-if="item" class="w-full text-secondary-900" v-bind="$attrs" itemscope>
    <div class="relative">
      <button
        type="button"
        aria-label="like"
        class="absolute top-2 right-3.5 z-[2] flex size-9 items-center justify-center rounded-full bg-white text-secondary-900 shadow-sm transition hover:bg-gray-100"
        @click="
          item.id
            ? inFavorite
              ? removeFromFavorites(item.id)
              : addToFavorites(item.id)
            : undefined
        "
      >
        <UIcon
          name="i-lucide-heart"
          class="size-5 shrink-0"
          :class="inFavorite ? 'fill-error-600 text-error-600' : ''"
        />
      </button>
      <UCarousel
        v-if="!isMobileOrTablet && item.photos.length"
        ref="photosCarousel"
        v-slot="{ item: photo }"
        :items="item.photos"
        :arrows="false"
        :loop="item.photos.length > 1"
        class="h-[170px] overflow-hidden rounded-2xl"
        :ui="{
          viewport: 'h-full',
          container: 'ms-0 h-full',
          item: 'h-full basis-full ps-0'
        }"
      >
        <NuxtLink
          :to="listingLink"
          class="block h-[170px]"
          :target="openBlank ? '_blank' : null"
          :rel="!item.isHotelType ? 'nofollow' : null"
          @click="rememberCatalogOrigin"
        >
          <img
            :src="photo"
            :alt="item.title"
            class="block size-full object-cover object-center"
            loading="lazy"
            itemprop="image"
          >
        </NuxtLink>
      </UCarousel>
      <template v-if="!isMobileOrTablet && item.photos.length > 1">
        <button
          type="button"
          aria-label="Предыдущее фото"
          class="absolute left-3 top-1/2 z-[2] flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-secondary-900 shadow-sm transition hover:bg-gray-100"
          @click="scrollPhotos('prev')"
        >
          <UIcon name="i-lucide-chevron-left" class="size-5 shrink-0" />
        </button>
        <button
          type="button"
          aria-label="Следующее фото"
          class="absolute right-3 top-1/2 z-[2] flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-secondary-900 shadow-sm transition hover:bg-gray-100"
          @click="scrollPhotos('next')"
        >
          <UIcon name="i-lucide-chevron-right" class="size-5 shrink-0" />
        </button>
      </template>

      <div v-else class="flex gap-4 overflow-x-auto">
        <NuxtLink
          v-for="(photo, index) in item.photos"
          :key="`${photo}-${index}`"
          :to="listingLink"
          class="h-[170px] w-[calc(170px*5/3)] shrink-0 overflow-hidden rounded-2xl"
          :target="openBlank ? '_blank' : null"
          :rel="!item.isHotelType ? 'nofollow' : null"
          @click="rememberCatalogOrigin"
        >
          <img
            :src="photo"
            :alt="item.title"
            class="block size-full object-cover object-center"
            loading="lazy"
            itemprop="image"
          >
        </NuxtLink>
      </div>
    </div>

    <div class="mt-[10px] md:mt-3">
      <div v-if="target === 'lk'" class="mb-2">
        <UBadge v-if="!item.validated" color="tertiary" variant="solid">
          Ожидает проверки
        </UBadge>
        <UBadge v-else color="success" variant="solid">
          Объект размещен
        </UBadge>
      </div>

      <div class="mb-2 flex items-start gap-2">
        <NuxtLink
          :to="listingLink"
          class="min-w-0 flex-1"
          :target="openBlank ? '_blank' : null"
          :rel="!item.isHotelType ? 'nofollow' : null"
          @click="rememberCatalogOrigin"
        >
          <h3 class="overflow-hidden text-ellipsis whitespace-nowrap text-[18px] font-semibold">
            {{ item.title }}
          </h3>
        </NuxtLink>
        <span
          v-if="ratingLabel"
          class="mt-0.5 inline-flex shrink-0 items-center gap-0.5 rounded-full bg-primary-100 px-2 py-1 text-sm font-semibold leading-none text-primary-800"
        >
          <UIcon name="i-lucide-star" class="size-3.5 fill-primary-700 text-primary-700" />
          {{ ratingLabel }}
        </span>
      </div>

      <div class="-ml-1 mb-3 mt-1 flex items-center gap-1 text-sm text-secondary-500">
        <UIcon name="i-lucide-map-pin" class="size-5 text-primary-700" />
        <div>{{ item.city }}{{ seaDistance ? `, ${seaDistance}` : '' }}</div>
      </div>

      <div v-if="isTours && tour" class="mb-2">
        <div class="flex items-center justify-between gap-2">
          <div class="font-semibold text-secondary-500" itemprop="price">
            {{ tourPriceLabel }}
          </div>
          <div class="flex shrink-0 items-center gap-1 text-primary-700" aria-hidden="true">
            <UIcon v-for="icon in includeIcons" :key="icon" :name="icon" class="size-[18px]" />
          </div>
        </div>
        <p class="mt-1 text-sm text-secondary-500">
          {{ formatDays(tour.nightsCount) }}
          <template v-if="mealLabel">
            · {{ mealLabel }}
          </template>
        </p>
      </div>

      <div v-else class="mb-2">
        <div class="flex gap-0.5">
          <span
            v-if="dailyPriceLabel"
            itemprop="price"
            class="font-semibold text-primary-700"
          >
            {{ dailyPriceLabel }}
          </span>
          <span v-else class="font-semibold text-secondary-500">По запросу</span>
          <template v-if="dailyPriceLabel">
            <UIcon name="i-lucide-dot" class="size-6 text-secondary-500" />
            <span class="flex items-center font-normal leading-6 text-secondary-500">за ночь</span>
          </template>
        </div>
        <p v-if="listing?.calculatedPrices" class="mt-1 text-sm text-secondary-500">
          {{ formatDays(listing.calculatedPrices.nightsCount) }}:
          <span itemprop="priceRange" class="font-semibold text-secondary-900">
            {{ listing.isHotelType ? 'от ' : ''
            }}{{ listing.calculatedPrices.totalPrice?.toLocaleString('ru-RU') }} ₽
          </span>
        </p>
      </div>

      <div
        v-if="authUser && authUser.role === 'ADMIN'"
        class="mt-3 flex flex-wrap items-center gap-2"
      >
        <UBadge
          variant="soft"
          :color="item.sourceType === 'ALEAN' ? 'tertiary' : 'primary'"
          class="px-3 py-1 text-sm font-medium"
          :class="item.sourceType === 'ALEAN' ? 'bg-tertiary-100 text-tertiary-800' : 'bg-primary-100 text-primary-800'"
          :label="item.sourceType === 'ALEAN' ? 'Алеан' : 'Наш'"
        />
        <UBadge
          v-if="item.catalogPosition != null"
          variant="soft"
          color="neutral"
          icon="i-lucide-list-ordered"
          class="bg-neutral-100 px-3 py-1 text-sm font-medium text-secondary-800"
          :label="`Каталог ${item.catalogPosition}`"
        />
        <UBadge
          v-if="item.cityPosition != null"
          variant="soft"
          color="neutral"
          icon="i-lucide-map-pin"
          class="bg-neutral-100 px-3 py-1 text-sm font-medium text-secondary-800"
          :label="`Город ${item.cityPosition}`"
        />
        <UBadge
          variant="soft"
          color="neutral"
          icon="i-lucide-calendar"
          class="bg-neutral-100 px-3 py-1 text-sm font-medium text-secondary-800"
          :label="
            new Date(item.createdAt).toLocaleDateString('ru-RU', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric'
            })
          "
        />
        <UBadge
          v-if="listing?.calculatedPrices && !listing.calculatedPrices.hasPricePeriods"
          variant="soft"
          color="warning"
          icon="i-lucide-triangle-alert"
          class="bg-[#fff1d6] px-3 py-1 text-sm font-medium text-[#8a4b08]"
          label="Без периодов"
        />
      </div>
    </div>
  </article>
</template>
