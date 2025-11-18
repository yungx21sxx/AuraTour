<script setup lang="ts">
  import useListing from '~/modules/Listing/composables/useListing';
  import ListingRoomItem from '~/modules/Listing/components/ListingPage/ListingRoomItem.vue';
  import { getWordWithProperEnding } from '~/modules/Listing/utils/stringTransformers';
  import useListingBooking from '~/modules/Listing/composables/useListingBooking';

  const { listing } = useListing();

  const extraPlacesInfo = computed(() => {
    const { extraPlacesCount, extraPlacePrice, extraPlaceFreeAge } = listing.value;

    // Если хотя бы одно из полей отсутствует, не отображаем информацию
    if (extraPlacePrice === null) {
      return null;
    }

    let result = 'Дополнительное место';

    if (extraPlacePrice > 0) {
      result += ` за ${extraPlacePrice.toLocaleString('ru-RU')} ₽`;
    }

    if (extraPlaceFreeAge && extraPlaceFreeAge > 0) {
      result += `, дети до ${getWordWithProperEnding(extraPlaceFreeAge, 'год')} бесплатно`;
    }

    return result;
  });
  const { listingBookingInfo } = useListingBooking();
  const hasBookingDates = computed(() => {
    return listingBookingInfo.value.checkIn && listingBookingInfo.value.checkOut;
  });
</script>

<template>
  <div v-if="listing.rooms.length > 0" class="rooms mt-8">
    <h2 class="rooms__title">Номера и цены</h2>
    <v-alert
      v-if="!hasBookingDates"
      class="mb-4"
      type="info"
      color="primary"
      text="Выберите даты"
    />
    <v-alert
      v-if="extraPlacesInfo"
      class="mb-6"
      type="info"
      color="primary"
      :text="extraPlacesInfo"
    ></v-alert>
    <v-expansion-panels multiple>
      <ListingRoomItem v-for="room of listing.rooms" :key="room.id" :room="room" />
    </v-expansion-panels>
  </div>
</template>

<style scoped lang="scss">
  .chip {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    border-radius: 999px;
    color: #626262;
    background: #f1f3f9;
    padding: 3px 12px;
  }

  .rooms__title {
    margin-bottom: 16px;
  }

  .room {
    &.no-photos &__main {
      display: block !important;
    }

    &__included {
      margin-top: 8px;
      color: #6a6d81 !important;
      font-size: 14px;
    }
    &__main {
      display: grid;
      grid-template-columns: 250px 1fr;
      gap: 16px;
    }
    &__title {
      margin-bottom: 8px;
    }

    &__carousel {
      height: 200px;
      border-radius: 12px;
    }
    &__amenities {
      display: flex;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    &__amenity {
      color: #6a6d81;
      //margin-right: 8px;
      display: flex;
      align-items: center;
      font-size: 14px;
      &:not(&_last)::after {
        align-items: center;
        content: '·';
        display: flex;
        height: 14px;
        font-size: 20px;
        justify-content: center;
        left: -14px;
        width: 14px;
      }
    }
  }

  .order {
    display: flex;
    margin-top: 16px;
    justify-content: space-between;
    align-items: center;
    .price {
      font-weight: bold;
      font-size: 20px;
    }
  }
</style>
