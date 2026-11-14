<script setup lang="ts">
  import type { RoomCategory } from '#shared/types/response/alean.response';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import RoomPhotoSlider from '~/modules/Listing/widgets/gallery/ui/RoomPhotoSlider.vue';
  import useBookingCheckoutNavigation from '~/modules/Listing/features/booking-checkout-navigation/model/useBookingCheckoutNavigation';
  import { formatDays, getPlacesString } from '#shared/utils/wordForms';
  import InfoRow from '../../listing-page/ui/InfoRow.vue';
  import ContentTree from './ContentTree.vue';

  const { openHotelCheckout } = useBookingCheckoutNavigation();

  const props = defineProps<{
    room: RoomCategory;
  }>();

  function formatAccommodationString(input: string): string {
    return (
      input
        // Добавляем пробел между цифрой и словом (если его нет)
        .replace(/(\d)([а-яА-Я])/g, '$1 $2')
        // Добавляем пробел до "на дополнительное место", если его нет
        .replace(/\s*\+\s*/g, ' + ')
        // Убираем лишние пробелы по краям
        .replace(/\s+/g, ' ')
        .trim()
    );
  }

  const selectedOfferKey = ref<string | null>(null);

  function offerKey(price: { packetId: string; roomPlacingId: string }) {
    return `${price.packetId}:${price.roomPlacingId}`;
  }

  const selectedOffer = computed(() => {
    const prices = props.room.calculatedPrices;
    if (!prices?.length) {
      return null;
    }

    return prices.find((price) => offerKey(price) === selectedOfferKey.value) ?? prices[0] ?? null;
  });

  watch(
    () => props.room.calculatedPrices,
    (prices) => {
      if (!prices?.length) {
        selectedOfferKey.value = null;
        return;
      }

      const stillAvailable = prices.some((price) => offerKey(price) === selectedOfferKey.value);
      if (!stillAvailable) {
        selectedOfferKey.value = offerKey(prices[0]!);
      }
    },
    { immediate: true },
  );

  function bookSelectedOffer() {
    if (!selectedOffer.value) {
      return;
    }

    void openHotelCheckout(props.room.id, {
      packetId: selectedOffer.value.packetId,
      roomPlacingId: selectedOffer.value.roomPlacingId,
    });
  }

  const showPrices = ref(false);
  const priceContainer = ref<HTMLElement | null>(null);
  watch(showPrices, async (newValue) => {
    await nextTick();

    if (!priceContainer.value) {
      return;
    }

    if (newValue) {
      priceContainer.value.style.maxHeight = `${priceContainer.value.scrollHeight}px`;
    } else {
      priceContainer.value.style.maxHeight = '0px';
    }
  });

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
    'декабря',
  ];
</script>

<template>
  <v-expansion-panel
    :key="room.id"
    :class="[
      'room',
      {
        'no-photos': !room.RoomImageList || room.RoomImageList.length === 0,
      },
    ]"
    tag="div"
  >
    <v-expansion-panel-title>
      <div class="flex-1 w-full">
        <h3 class="room__title mb-1 text-lg font-semibold text-md3-onSurface">
          {{ room.RoomCategoryName || room.RoomCategoryShortName }}
        </h3>
        <div
          v-if="room.BaseSeatQuantity || room.RoomArea"
          class="room__title-info flex gap-4 text-md3-onSurfaceVariant text-sm"
        >
          <span v-if="room.BaseSeatQuantity">{{
            getPlacesString(parseInt(room.BaseSeatQuantity))
          }}</span>
          <span v-if="room.RoomArea">{{ room.RoomArea }} м<sup>2</sup></span>
        </div>
        <div
          v-if="room.calculatedPrices"
          class="flex mt-4 gap-4 justify-between md:items-center max-md:flex-col"
        >
          <div class="order__info">
            <div class="order__price">
              <div class="price font-bold text-xl text-md3-primary">
                от {{ room.calculatedPrices[0]?.totalPrice?.toLocaleString('ru-RU') }} ₽
              </div>
              <span class="order__price_info"
                >Цена за {{ formatDays(room.calculatedPrices[0]?.nightsCount ?? 0) }}</span
              >
            </div>
          </div>
          <div class="flex gap-4 max-md:flex-col-reverse max-md:gap-2">
            <v-btn variant="tonal" class="order__btn"> Подробнее </v-btn>
          </div>
        </div>
      </div>
    </v-expansion-panel-title>

    <v-expansion-panel-text class="room-content">
      <div class="room__main">
        <div v-if="room.calculatedPrices?.length" class="room-offers" @click.stop>
          <p class="room-offers__title">Вариант проживания</p>
          <v-radio-group
            v-model="selectedOfferKey"
            class="room-offers__group"
            hide-details
            color="primary"
          >
            <v-radio
              v-for="prices of room.calculatedPrices"
              :key="`${room.id}-${prices.packetId}-${prices.roomPlacingId}`"
              :value="offerKey(prices)"
              class="room-offer"
              :class="{ 'room-offer--selected': selectedOfferKey === offerKey(prices) }"
              density="comfortable"
            >
              <template #label>
                <span class="room-offer__content">
                  <span class="room-offer__main">
                    <span class="room-offer__packet">{{ prices.packetName }}</span>
                    <span class="room-offer__placing">
                      {{ formatAccommodationString(prices.placingName) }}
                    </span>
                  </span>
                  <span class="room-offer__price-block">
                    <span class="room-offer__price">
                      {{ prices.totalPrice.toLocaleString('ru-RU') }} ₽
                    </span>
                    <span class="room-offer__nights">за {{ formatDays(prices.nightsCount) }}</span>
                  </span>
                </span>
              </template>
            </v-radio>
          </v-radio-group>
          <BtnPrimary
            class="order__btn room-offers__book"
            aria-label="Оставить заявку на бронирование"
            :disabled="!selectedOffer"
            @click.stop="bookSelectedOffer"
          >
            Забронировать
          </BtnPrimary>
        </div>
        <div class="w-[800px] max-[1200px]:w-full">
          <RoomPhotoSlider
            v-if="room.RoomImageList && room.RoomImageList.length > 0"
            :alean-photos="room.RoomImageList"
            source-type="ALEAN"
            :room-id="room.id"
          />
        </div>

        <div class="p-4">
          <div class="mt-6">
            <div class="">
              <InfoRow label="Тип номера" :value="room.RoomTypeName" />
              <InfoRow label="Доп. место" :value="room.ExtSeatKind" />
              <InfoRow label="Кол-во осн. мест" :value="room.BaseSeatQuantity" />
              <InfoRow label="Кол-во доп. мест" :value="room.ExtSeatQuantity" />
              <InfoRow v-if="room.RoomArea" label="Площадь" :value="`${room.RoomArea} м²`" />
            </div>

            <ContentTree v-if="room.InteriorList" :list="room.InteriorList" />
          </div>
        </div>
      </div>
    </v-expansion-panel-text>
  </v-expansion-panel>
</template>

<style scoped lang="scss">
  .room-offers {
    padding: 4px 8px 16px;

    &__title {
      margin: 4px 0 0;
      color: rgb(var(--md3-onSurface));
      font-size: 15px;
      font-weight: 600;
    }

    &__book {
      margin-top: 16px;
    }

    :deep(.room-offers__group) {
      margin-top: 4px;
    }

    :deep(.room-offer.v-selection-control) {
      align-items: flex-start;
      width: 100%;
      margin-top: 10px;
      padding: 12px 14px;
      border: 1px solid rgba(106, 109, 117, 0.35);
      border-radius: 16px;
      background: #fff;
    }

    :deep(.room-offer--selected.v-selection-control) {
      border-color: rgb(var(--v-theme-primary));
      background: rgba(var(--v-theme-primary), 0.06);
    }

    :deep(.room-offer .v-label) {
      width: 100%;
      height: auto;
      opacity: 1;
      white-space: normal;
    }
  }

  .room-offer__content {
    display: flex;
    width: 100%;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }

  .room-offer__main {
    display: flex;
    min-width: 0;
    flex-direction: column;
    gap: 4px;
  }

  .room-offer__packet {
    color: rgb(var(--md3-onSurface));
    font-size: 15px;
    font-weight: 600;
    line-height: 1.35;
  }

  .room-offer__placing,
  .room-offer__nights {
    color: rgb(var(--md3-onSurfaceVariant));
    font-size: 13px;
    line-height: 1.4;
  }

  .room-offer__price-block {
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: flex-end;
    gap: 2px;
  }

  .room-offer__price {
    color: rgb(var(--md3-primary));
    font-size: 18px;
    font-weight: 700;
    line-height: 1.2;
    white-space: nowrap;
  }

  @media (max-width: 600px) {
    .room-offer__content {
      flex-direction: column;
      gap: 8px;
    }

    .room-offer__price-block {
      align-items: flex-start;
    }
  }

  .room-panels {
    margin-bottom: 16px;

    :deep(.v-expansion-panel-title) {
      padding: 16px;
    }

    :deep(.v-expansion-panel-text__wrapper) {
      padding: 0 16px 16px;
    }
  }

  .chip {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    border-radius: 999px;
    padding: 3px 12px;
  }

  .rooms__title {
    margin-bottom: 8px;
  }

  .room {
    &.no-photos &__main {
      display: block !important;
    }

    &__included {
      margin-top: 8px;
      font-size: 14px;
      text-wrap: wrap;
      width: 100%;
    }

    &__title {
      margin-bottom: 4px;
      font-size: 18px;
      font-weight: 600;
    }

    &__title-info {
      display: flex;
      gap: 16px;
      font-size: 14px;
    }

    &__carousel {
      height: 320px !important;
      border-radius: 16px;
      @media screen and (max-width: 600px) {
        height: 220px !important;
      }
    }

    &__amenities {
      display: flex;
      flex-wrap: wrap;
      margin-bottom: 16px;
    }
    &__amenity {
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

    &__amenities-tree {
      margin-bottom: 16px;
      margin-top: 16px;

      .amenities-title {
        margin-bottom: 8px;
        font-size: 16px;
        font-weight: 500;
      }
    }
  }

  .order {
    display: flex;
    margin-top: 16px;
    flex-wrap: wrap;
    gap: 16px;
    justify-content: space-between;
    align-items: center;
    .price {
      font-weight: bold;
      font-size: 20px;
    }
  }

  .listing-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
  }
</style>
