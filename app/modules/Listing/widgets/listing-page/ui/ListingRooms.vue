<script setup lang="ts">
  import { getWordWithProperEnding } from '#shared/utils/wordForms';
  import { useListingPageContext } from '~/modules/Listing/features/listing-session';
  import ListingRoomItem from '~/modules/Listing/widgets/listing-page/ui/ListingRoomItem.vue';
  import VTitle from '~/common/ui/base/VTitle.vue';

  const { document, stay, quote, openDatePicker } = useListingPageContext();
  const listing = computed(() =>
    document.value?.source === 'MANUAL' ? document.value.listing : null,
  );
  const rooms = computed(() => (quote.value?.source === 'MANUAL' ? quote.value.rooms : []));
  const hasBookingDates = computed(() => Boolean(stay.value.checkIn && stay.value.checkOut));

  const extraPlacesInfo = computed(() => {
    const extraPlacePrice = listing.value?.extraPlacePrice ?? null;
    const extraPlaceFreeAge = listing.value?.extraPlaceFreeAge ?? null;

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
</script>

<template>
  <div v-if="rooms.length > 0" class="rooms mt-8">
    <VTitle title="Номера и цены" align="left" />
    <UAlert v-if="!hasBookingDates" title="Выберите даты проживания" description="Чтобы посмотреть доступность и цены номеров" class="mb-4" color="info" variant="subtle">
      <template #actions>
        <UButton color="primary" class="w-full shrink-0 sm:w-auto" @click="openDatePicker()">
          Выбрать даты
        </UButton>
      </template>
    </UAlert>
    <UAlert v-if="extraPlacesInfo" title="Дополнительное место" description="extraPlacesInfo" class="mb-6" color="info" variant="subtle" />
    <div class="space-y-2">
      <ListingRoomItem v-for="room of rooms" :key="room.id" :room="room" />
    </div>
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
