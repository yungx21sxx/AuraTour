<script setup lang="ts">
  import type { IHotelSearchItem } from '#shared/types/response/search.response';
      import type {
    ICitySearchItem,
    IListingTypeSearchItem,
  } from '~/modules/Booking/types/response.types';
  import BookingSearchLocation from '~/common/ui/booking/BookingSearchLocation.vue';
  import AppModal from '~/common/ui/base/AppModal.vue';

  interface Props {
    modelValue: boolean;
    cities: ICitySearchItem[];
    listingTypes: IListingTypeSearchItem[];
  }

  interface Emits {
    (e: 'update:modelValue', value: boolean): void;
    (e: 'selectCity', city: ICitySearchItem): void;
    (e: 'selectListingType', listingType: IListingTypeSearchItem): void;
    (e: 'selectHotel', hotel: IHotelSearchItem): void;
  }

  const props = defineProps<Props>();
  const emit = defineEmits<Emits>();
  const device = useDevice();

  const isOpen = computed({
    get: () => props.modelValue,
    set: (value: boolean) => emit('update:modelValue', value),
  });

  function handleCitySelect(city: ICitySearchItem) {
    emit('selectCity', city);
    emit('update:modelValue', false);
  }

  function handleListingTypeSelect(listingType: IListingTypeSearchItem) {
    emit('selectListingType', listingType);
    emit('update:modelValue', false);
  }

  function handleHotelSelect(hotel: IHotelSearchItem) {
    emit('selectHotel', hotel);
    emit('update:modelValue', false);
  }
</script>

<template>
  <AppModal
    v-model:open="isOpen"
    title="Поиск жилья"
    description="Города, типы жилья и отели в одном месте"
    modal-class="max-w-[600px]"
  >
    <div :class="device.isMobile ? undefined : 'max-h-[70vh] overflow-y-auto'">
      <BookingSearchLocation
        :cities="cities"
        :listing-types="listingTypes"
        @city-select="handleCitySelect"
        @listing-type-select="handleListingTypeSelect"
        @hotel-select="handleHotelSelect"
      />
    </div>
  </AppModal>
</template>