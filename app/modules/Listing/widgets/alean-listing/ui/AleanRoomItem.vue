<script setup lang="ts">
import type { AleanCalculatedPrice, RoomCategory } from '#shared/types/response/alean.response'
import type { AleanTourQuotedPackage } from '~/modules/Listing/entities/listing/lib/quoteAleanTour'
import { formatStayQuery } from '#shared/booking/stayQuery'
import { formatDays, getPlacesString } from '#shared/utils/wordForms'
import useBookingCheckoutNavigation from '~/modules/Listing/features/booking-checkout-navigation/model/useBookingCheckoutNavigation'
import { useListingPageContext } from '~/modules/Listing/features/listing-session'
import RoomPhotoSlider from '~/modules/Listing/widgets/gallery/ui/RoomPhotoSlider.vue'
import AleanRoomFacts from './AleanRoomFacts.vue'
import AleanStayOffers from './AleanStayOffers.vue'
import AleanTourOffers from './AleanTourOffers.vue'

const props = defineProps<{
  room: RoomCategory
  tourPackages?: AleanTourQuotedPackage[]
  tourRoomKey?: string
  departCityName?: string | null
}>()
const bookingCheckout = useBookingCheckoutNavigation()
const listingPage = useListingPageContext()
const route = useRoute()

const isTourOffer = computed(() => props.tourPackages != null)
const coverPhoto = computed(() => {
  const photos = [...(props.room.RoomImageList ?? [])].sort((left, right) => left.Index - right.Index)
  return photos[0]?.Url || null
})

const roomItems = [
  {
    label: 'Номер',
    value: 'room',
    slot: 'room'
  }
]

const roomAccordionUi = {
  item: 'overflow-hidden rounded-xl border border-neutral-300 bg-neutral-50 last:border-b',
  trigger: 'rounded-none items-start gap-2 px-4 py-4 text-left',
  label: 'min-w-0 flex-1',
  trailingIcon: 'mt-1 size-5 shrink-0 text-secondary-500',
  body: 'border-t border-neutral-300 px-4 pb-4'
}

const headerOffer = computed(() => {
  if (isTourOffer.value) {
    const tourPackage = props.tourPackages?.[0]

    if (!tourPackage) {
      return null
    }

    return {
      totalPrice: tourPackage.totalPrice,
      nightsCount: tourPackage.nights
    }
  }

  const price = props.room.calculatedPrices?.[0]

  if (!price) {
    return null
  }

  return {
    totalPrice: price.totalPrice,
    nightsCount: price.nightsCount
  }
})

function readQueryString(value: unknown) {
  const raw = Array.isArray(value)
    ? value[0]
    : value

  if (raw == null) {
    return null
  }

  const text = String(raw).trim()

  return text || null
}

function chooseFlight(tourPackage: AleanTourQuotedPackage) {
  const listingDocument = listingPage.document.value
  const listing = listingDocument?.source === 'ALEAN'
    ? listingDocument.listing
    : null
  const departCityCid = readQueryString(route.query.departCityCid)

  if (!listing?.CID || !props.tourRoomKey || !departCityCid) {
    return
  }

  const stayQuery = formatStayQuery(listingPage.stay.value)
  const query: Record<string, string | string[]> = {
    cid: listing.CID,
    roomKey: props.tourRoomKey,
    departCityCid
  }

  if (tourPackage.tourCid) {
    query.tourCid = tourPackage.tourCid
  }

  for (const [key, value] of Object.entries(stayQuery)) {
    query[key] = Array.isArray(value)
      ? value.map(String)
      : String(value)
  }

  void navigateTo(
    {
      path: '/booking/tour',
      query
    },
    {
      open: {
        target: '_blank'
      }
    }
  )
}

function bookOffer(price: AleanCalculatedPrice) {
  void bookingCheckout.openHotelCheckout(props.room.id, {
    packetId: price.packetId,
    roomPlacingId: price.roomPlacingId
  })
}
</script>

<template>
  <UAccordion :key="room.id" type="multiple" :items="roomItems" :ui="roomAccordionUi">
    <template #default>
      <div class="flex w-full items-start gap-3">
        <img
          v-if="coverPhoto"
          :src="coverPhoto"
          alt=""
          class="size-14 shrink-0 rounded-xl object-cover"
        >
        <div class="min-w-0 flex-1">
        <h3 class="mb-1 text-base font-semibold text-secondary-900 md:text-lg">
          {{ room.RoomCategoryName || room.RoomCategoryShortName }}
        </h3>
        <div
          v-if="room.BaseSeatQuantity || room.RoomArea"
          class="flex gap-4 text-sm text-secondary-500"
        >
          <span v-if="room.BaseSeatQuantity">{{
            getPlacesString(parseInt(room.BaseSeatQuantity))
          }}</span>
          <span v-if="room.RoomArea">{{ room.RoomArea }} м<sup>2</sup></span>
        </div>
        <div v-if="headerOffer" class="mt-4 flex items-center justify-between gap-3">
          <div>
            <div class="text-xl font-bold text-primary-700">
              от {{ headerOffer.totalPrice.toLocaleString('ru-RU') }} ₽
            </div>
            <span class="text-sm text-secondary-500">
              Цена за {{ formatDays(headerOffer.nightsCount) }}
            </span>
          </div>
          <div
            v-if="isTourOffer"
            class="flex shrink-0 items-center gap-1 text-primary-700"
            aria-hidden="true"
          >
            <UIcon name="i-lucide-bed" class="size-[18px]" />
            <UIcon name="i-lucide-plane" class="size-[18px]" />
            <UIcon name="i-lucide-car" class="size-[18px]" />
          </div>
        </div>
        </div>
      </div>
    </template>

    <template #room-body>
      <AleanTourOffers
        v-if="isTourOffer && tourPackages?.length"
        :packages="tourPackages ?? []"
        :tour-room-key="tourRoomKey"
        :depart-city-name="departCityName"
        @book="chooseFlight"
      />
      <AleanStayOffers
        v-else-if="room.calculatedPrices?.length"
        :room-id="room.id"
        :prices="room.calculatedPrices ?? []"
        @book="bookOffer"
      />
      <RoomPhotoSlider
        v-if="room.RoomImageList && room.RoomImageList.length > 0"
        class="-mx-4 w-[calc(100%+2rem)]"
        :alean-photos="room.RoomImageList"
        source-type="ALEAN"
        :room-id="room.id"
      />
      <AleanRoomFacts :room="room" />
    </template>
  </UAccordion>
</template>
