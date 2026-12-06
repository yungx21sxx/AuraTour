<script setup lang="ts">
import type { IHotelSearchItem } from '#shared/types/response/search.response'
import type { IListingTypeSearchItem } from '~/modules/Booking/types/response.types'
import { useNotificationStore } from '~/common/notifications/useNotifications'
import { useBookingService } from '~/common/services/BookingService'
import LiqiudGlassCard from '~/common/ui/base/LiqiudGlassCard.vue'
import SetGuestSelector from '~/common/ui/booking/SetGuestSelector.vue'
import { useBookingSearchFields } from '~/common/ui/booking/useBookingSearchFields'
import BookingSearchLocationModal from '~/modules/Booking/components/BookingSearchLocationModal.vue'
import BookingSetDateModal from '~/modules/Booking/components/BookingSetDateModal.vue'
import TourSearchLocationModal from '~/modules/Booking/components/TourSearchLocationModal.vue'
import UniversalBookingModal from '~/modules/Booking/components/UniversalBookingModal.vue'

const emit = defineEmits(['submit'])

const fieldButtonClass = 'flex h-[70px] w-full items-center gap-2 border-0 bg-transparent pl-6 text-left shadow-none max-[600px]:h-[65px]'

const {
  bookingData,
  dates,
  selectedLocation,
  locationSubtitle,
  searchCities,
  searchListingTypes,
  searchDepartCities,
  beautifyDate,
  handleCitySelect,
  handleDepartCitySelect,
  handleAllAbkhaziaSelect,
  handleDateSave,
  hasTourDepartCity,
  hasTourArrival,
  tourSearchAlert
} = useBookingSearchFields()

const { isMobileOrTablet } = useDevice()

const bookingService = useBookingService()

const notifications = useNotificationStore()
const dateInputError = ref(false)
const routeError = ref(false)
const isLocationModalOpen = ref(false)
const isDateModalOpen = ref(false)
const isUniversalModalOpen = ref(false)
const universalStartStep = ref<'location' | 'dates' | 'guests'>('location')
const universalSingleStep = ref(false)

function openLocationModal() {
  if (isMobileOrTablet) {
    universalStartStep.value = 'location'
    universalSingleStep.value = false
    isUniversalModalOpen.value = true
  } else {
    isLocationModalOpen.value = true
  }
}

function openDateModal() {
  if (isMobileOrTablet) {
    universalStartStep.value = 'dates'
    universalSingleStep.value = false
    isUniversalModalOpen.value = true
  } else {
    isDateModalOpen.value = true
  }
}

function clearResolvedTourErrors() {
  if (hasTourDepartCity() && hasTourArrival())
    routeError.value = false
  if (dates.value.from && dates.value.to)
    dateInputError.value = false
}

async function onSubmit() {
  if (bookingData.searchMode === 'tours') {
    const hasDates = Boolean(dates.value.from && dates.value.to)
    routeError.value = !hasTourDepartCity() || !hasTourArrival()
    dateInputError.value = !hasDates
    const message = tourSearchAlert(hasDates)

    if (message) {
      notifications.error(message)
      return false
    }
  }

  emit('submit')
  await bookingService.goToCatalog()
  return true
}

function handleListingTypeSelect(listingType: IListingTypeSearchItem) {
  bookingData.setSelectedListingType(listingType)
}

function handleHotelSelect(hotel: IHotelSearchItem) {
  bookingData.setSelectedHotel(hotel)
}

function handleNeedDepartCity() {
  notifications.error('Сначала выберите город вылета')
}

function openGuestsUniversal() {
  if (isMobileOrTablet) {
    universalStartStep.value = 'guests'
    universalSingleStep.value = false
    isUniversalModalOpen.value = true
  }
}

function handleUniversalClose() {
  isUniversalModalOpen.value = false
}

watch(
  () => [
    bookingData.selectedDepartCity,
    bookingData.selectedCity,
    bookingData.tourAllAbkhazia,
    dates.value.from,
    dates.value.to
  ],
  () => clearResolvedTourErrors()
)
</script>

<template>
  <LiqiudGlassCard class="bg-neutral-50 rounded-2xl text-secondary-900">
    <div
      class="relative block rounded-2xl min-[751px]:grid min-[751px]:grid-cols-[0.7fr_1fr_1fr_140px] min-[751px]:items-center min-[751px]:pr-4 min-[891px]:grid-cols-[270px_1fr_0.7fr_170px]"
    >
      <button
        type="button"
        :class="[fieldButtonClass, routeError ? '!text-error-700' : 'text-secondary-900']"
        @click="openLocationModal"
      >
        <UIcon name="i-lucide-search" class="size-6" :class="routeError ? '!text-error-700' : undefined" />
        <span v-if="!selectedLocation && !locationSubtitle">
          {{ bookingData.searchMode === 'tours' ? 'Откуда и куда' : 'Город или отель' }}
        </span>
        <div v-else class="flex flex-col gap-0.5">
          <span class="font-medium text-sm">{{ selectedLocation || 'Куда летим' }}</span>
          <span
            v-if="locationSubtitle"
            class="text-xs"
            :class="routeError ? '!text-error-700' : 'text-secondary-500'"
          >
            {{ locationSubtitle }}
          </span>
        </div>
      </button>
      <div class="flex w-full">
        <button
          type="button"
          :class="[fieldButtonClass, dateInputError ? '!text-error-700' : 'text-secondary-900']"
          @click="openDateModal"
        >
          <UIcon
            name="i-lucide-calendar"
            class="size-6"
            :class="dateInputError ? '!text-error-700' : undefined"
          />
          <span v-if="!dates.from">Заезд</span>
          <span v-else>{{ beautifyDate(dates.from) }}</span>
        </button>
        <button
          type="button"
          :class="[fieldButtonClass, dateInputError ? '!text-error-700' : 'text-secondary-900']"
          @click="openDateModal"
        >
          <UIcon
            name="i-lucide-calendar"
            class="size-6"
            :class="dateInputError ? '!text-error-700' : undefined"
          />
          <span v-if="!dates.to">Выезд</span>
          <span v-else>{{ beautifyDate(dates.to) }}</span>
        </button>
      </div>

      <SetGuestSelector
        v-model:peaple-count="bookingData.peopleCount"
        :use-external-on-mobile="true"
        @open-external="openGuestsUniversal"
      >
        <template #activator="{ activatorProps, describedGroup }">
          <button
            type="button"
            :class="[fieldButtonClass, 'text-secondary-900']"
            v-bind="activatorProps"
          >
            <UIcon name="i-lucide-user" class="size-6" />
            <span>{{ describedGroup }}</span>
          </button>
        </template>
      </SetGuestSelector>

      <div class="max-[750px]:px-4 max-[750px]:pb-4">
        <UButton color="primary" block class="w-full" @click="onSubmit">
          {{ bookingData.searchMode === 'tours' ? 'Найти туры' : 'Найти жилье' }}
          <template #trailing>
            <UIcon name="i-lucide-circle-arrow-right" class="size-[18px]" />
          </template>
        </UButton>
      </div>
    </div>
  </LiqiudGlassCard>

  <!-- Модальные окна -->
  <UniversalBookingModal
    v-model="isUniversalModalOpen"
    v-model:peaple-count="bookingData.peopleCount"
    :cities="searchCities"
    :listing-types="searchListingTypes"
    :depart-cities="searchDepartCities"
    :date-from="dates.from"
    :date-to="dates.to"
    :start-step="universalStartStep"
    :single-step="universalSingleStep"
    :submit="onSubmit"
    @select-city="handleCitySelect"
    @select-listing-type="handleListingTypeSelect"
    @select-hotel="handleHotelSelect"
    @select-depart-city="handleDepartCitySelect"
    @select-all-abkhazia="handleAllAbkhaziaSelect"
    @save-dates="handleDateSave"
    @close="handleUniversalClose"
  />

  <TourSearchLocationModal
    v-if="bookingData.searchMode === 'tours'"
    v-model="isLocationModalOpen"
    :depart-cities="searchDepartCities"
    :cities="searchCities"
    :selected-depart-city="bookingData.selectedDepartCity"
    :selected-city="bookingData.selectedCity"
    :tour-all-abkhazia="bookingData.tourAllAbkhazia"
    @select-depart-city="handleDepartCitySelect"
    @select-city="handleCitySelect"
    @select-all-abkhazia="handleAllAbkhaziaSelect"
    @need-depart-city="handleNeedDepartCity"
  />
  <BookingSearchLocationModal
    v-else
    v-model="isLocationModalOpen"
    :cities="searchCities"
    :listing-types="searchListingTypes"
    @select-city="handleCitySelect"
    @select-listing-type="handleListingTypeSelect"
    @select-hotel="handleHotelSelect"
  />

  <BookingSetDateModal
    v-model="isDateModalOpen"
    :date-from="dates.from"
    :date-to="dates.to"
    @save="handleDateSave"
  />
</template>
