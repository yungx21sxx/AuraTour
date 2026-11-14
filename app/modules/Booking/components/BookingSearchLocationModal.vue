<script setup lang="ts">
  import type { IHotelSearchItem } from '#shared/types/response/search.response';
  import { mdiArrowLeftCircleOutline } from '@mdi/js';
  import type {
    ICitySearchItem,
    IListingTypeSearchItem,
  } from '~/modules/Booking/types/response.types';
  import BookingSearchLocation from '~/common/ui/booking/BookingSearchLocation.vue';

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

  const { isMobileOrTablet } = useDevice();

  const localModelValue = computed({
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
  <v-dialog v-model="localModelValue" :fullscreen="isMobileOrTablet" width="600px">
    <v-card
      :class="[
        'modal',
        {
          modal_desktop: !isMobileOrTablet,
        },
      ]"
    >
      <v-card-item>
        <div class="modal__header">
          <v-btn
            :icon="mdiArrowLeftCircleOutline"
            variant="tonal"
            @click="localModelValue = false"
          />
          <div>
            <h3 class="font-bold">Поиск жилья</h3>
            <p class="text-sm text-md3-onSurfaceVariant">
              Города, типы жилья и отели в одном месте
            </p>
          </div>
        </div>

        <div class="modal__content">
          <BookingSearchLocation
            :cities="cities"
            :listing-types="listingTypes"
            @city-select="handleCitySelect"
            @listing-type-select="handleListingTypeSelect"
            @hotel-select="handleHotelSelect"
          />
        </div>
      </v-card-item>
    </v-card>
  </v-dialog>
</template>

<style scoped lang="scss">
  .modal__header {
    display: flex;
    align-items: center;
    gap: 32px;
    margin-bottom: 32px;
  }

  .modal__content {
    overflow-y: auto;
    scrollbar-width: thin;

    &::-webkit-scrollbar {
      width: 6px;
    }

    &::-webkit-scrollbar-track {
      border-radius: 10px;
    }

    &::-webkit-scrollbar-thumb {
      border-radius: 10px;
    }
  }

  .modal_desktop {
    .modal__content {
      height: 500px;
    }
  }
</style>
