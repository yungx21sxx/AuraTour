<script setup lang="ts">
import type { ManualRoomDataResponse } from '#shared/types/response/listing.response'
import type { IPhoto } from '~/modules/Listing/entities/listing/model/response.types'
import { formatDays, getPlacesString, getRoomString } from '#shared/utils/wordForms'
import BtnPrimary from '~/common/ui/base/BtnPrimary.vue'
import BedIcon from '~/common/ui/icons/listing/BedIcon.vue'
import FitIcon from '~/common/ui/icons/listing/FitIcon.vue'
import RoomsIcon from '~/common/ui/icons/listing/RoomsIcon.vue'
import useBookingCheckoutNavigation from '~/modules/Listing/features/booking-checkout-navigation/model/useBookingCheckoutNavigation'
import RoomPhotoSlider from '~/modules/Listing/widgets/gallery/ui/RoomPhotoSlider.vue'
import { chipIcon } from '~/modules/Listing/widgets/listing-page/lib/chipIcons'

const props = defineProps<{
  room: ManualRoomDataResponse
}>()

const { openListingCheckout } = useBookingCheckoutNavigation()

const showPrices = ref(false)
const roomItems = computed(() => [
  { label: props.room.name, value: 'room' }
])
const roomAccordionUi = {
  item: 'overflow-hidden rounded-xl border border-neutral-300 bg-neutral-50 last:border-b',
  trigger: 'rounded-none items-start gap-2 px-4 py-4 text-left',
  label: 'min-w-0 flex-1',
  trailingIcon: 'mt-1 size-5 shrink-0 text-secondary-500',
  body: 'border-t border-neutral-300 px-4 pb-4'
}
const priceContainer = ref<HTMLElement | null>(null)
watch(showPrices, async (newValue) => {
  await nextTick()

  if (!priceContainer.value) {
    return
  }

  if (newValue) {
    priceContainer.value.style.maxHeight = `${priceContainer.value.scrollHeight}px`
  } else {
    priceContainer.value.style.maxHeight = '0px'
  }
})

const togglePrices = () => (showPrices.value = !showPrices.value)

const months = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря'
]

const formattedPricePeriods = computed(() => {
  if (!props.room.pricePeriods || props.room.pricePeriods.length === 0)
    return []

  const { pricePeriods } = props.room
  return pricePeriods
    .map(({ price, startDay, endDay, startMonth, endMonth }) => {
      const start = `${startDay} ${months[startMonth - 1]}`
      const end = `${endDay} ${months[endMonth - 1]}`
      const range = startMonth === endMonth
        ? `${start} - ${end}`
        : `${start} - ${end}`
      return { price, range }
    })
    .sort((a, b) => {
      const aStartMonth = pricePeriods.find(p => p.price === a.price)?.startMonth || 0
      const bStartMonth = pricePeriods.find(p => p.price === b.price)?.startMonth || 0
      const aStartDay = pricePeriods.find(p => p.price === a.price)?.startDay || 0
      const bStartDay = pricePeriods.find(p => p.price === b.price)?.startDay || 0
      return aStartMonth - bStartMonth || aStartDay - bStartDay
    })
})

const coverPhoto = computed(() => {
  const photos = [...props.room.photos].sort((left, right) => left.index - right.index)
  return photos[0]?.urlMin || null
})

const roomPhotos = computed<IPhoto[]>(() => {
  return props.room.photos.map((photo, index) => ({
    id: photo.id,
    index: photo.index,
    urlFull: photo.urlFull,
    urlMin: photo.urlMin,
    position: index
  }))
})
</script>

<template>
  <UAccordion :key="room.id" type="single" collapsible :items="roomItems" :ui="roomAccordionUi">
    <template #default>
      <div class="flex w-full items-start gap-3">
        <img
          v-if="coverPhoto"
          :src="coverPhoto"
          alt=""
          class="size-14 shrink-0 rounded-xl object-cover"
        >
        <div class="min-w-0 flex-1">
        <h3 class="mb-1 text-lg font-semibold text-secondary-900">
          {{ room.name }}
        </h3>
        <div class="listing-chips">
          <div class="chip">
            <BedIcon />
            <span>
              {{ getPlacesString(room.places) }}
              {{ (room.extraPlaces ?? 0) > 0 ? `, ${room.extraPlaces} доп.` : '' }}
            </span>
          </div>
          <div class="chip">
            <FitIcon />
            <span> {{ room.area }} м<sup>2</sup> </span>
          </div>
          <div class="chip">
            <RoomsIcon />
            <span>
              {{ getRoomString(room.roomCount) }}
            </span>
          </div>
        </div>
        <client-only>
          <div
            v-if="room.calculatedPrices"
            class="flex mt-4 gap-4 justify-between md:items-center max-md:flex-col"
          >
            <div class="order__info">
              <div class="order__price">
                <div class="price font-bold text-xl text-primary-700">
                  {{ room.calculatedPrices?.totalPrice?.toLocaleString('ru-RU') }} ₽
                </div>
                <span class="order__price_info">Цена за {{ formatDays(room.calculatedPrices?.nightsCount) }}</span>
              </div>
            </div>
            <div class="flex gap-4 max-md:flex-col-reverse max-md:gap-2">
              <BtnPrimary class="z-[100]" @click.stop="openListingCheckout(room.id)">
                Забронировать
              </BtnPrimary>
            </div>
          </div>
        </client-only>
        </div>
      </div>
    </template>
    <template #body>
      <div>
        <client-only>
          <RoomPhotoSlider
            class="-mx-4 w-[calc(100%+2rem)]"
            :manual-listing-photos="roomPhotos"
            source-type="MANUAL"
            :room-id="room.id"
          />
        </client-only>
        <div>
          <UButton
            v-if="room.pricePeriods && room.pricePeriods.length > 0"
            color="neutral"
            variant="soft"
            class="mt-2"
            @click="togglePrices"
          >
            <template #leading>
              <UIcon name="i-lucide-calendar" class="size-[18px]" />
            </template>
            {{ showPrices ? 'Скрыть цены' : 'См. все цены' }}
          </UButton>
          <div
            ref="priceContainer"
            :class="{ expanded: showPrices }"
            class="overflow-hidden max-h-0 transition-all duration-300 ease-in-out"
          >
            <table class="mt-2 w-full text-left text-sm">
              <thead>
                <tr class="border-b border-neutral-300">
                  <th class="py-2 pr-4 font-medium">
                    Дата
                  </th>
                  <th class="py-2 font-medium">
                    Цена
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="period of formattedPricePeriods"
                  :key="period.range"
                  class="border-b border-neutral-200"
                >
                  <td class="py-2 pr-4">
                    {{ period.range }}
                  </td>
                  <td class="py-2">
                    {{ period.price.toLocaleString('ru-RU') }} ₽
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="mt-6">
            <div class="">
              <InfoRow label="Кол-во осн. мест" :value="String(room.places)" />
              <InfoRow
                label="Кол-во доп. мест"
                :value="room.extraPlaces === null ? undefined : String(room.extraPlaces)"
              />
              <InfoRow v-if="room.area" label="Площадь" :value="`${room.area} м²`" />
            </div>
            <div class="mt-4 flex flex-wrap gap-2">
              <span
                v-for="amenity of room.amenities"
                :key="amenity"
                class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 px-3 text-sm font-medium text-secondary-900"
              >
                <UIcon :name="chipIcon(amenity)" class="size-4 shrink-0 text-primary-700" />
                {{ amenity }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </template>
  </UAccordion>
</template>

<style scoped lang="scss">
  .chip {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    border-radius: 999px;
    color: var(--color-secondary-500);
  }

  .listing-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 8px;
  }
</style>
