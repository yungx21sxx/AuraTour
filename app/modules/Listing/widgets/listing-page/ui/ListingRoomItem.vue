<script setup lang="ts">
  import type { ManualRoomDataResponse } from '#shared/types/response/listing.response';
  import { mdiCalendar } from '@mdi/js';
  import type { IPhoto } from '~/modules/Listing/entities/listing/model/response.types';
  import useBookingCheckoutNavigation from '~/modules/Listing/features/booking-checkout-navigation/model/useBookingCheckoutNavigation';
  import RoomPhotoSlider from '~/modules/Listing/widgets/gallery/ui/RoomPhotoSlider.vue';
  import BtnPrimary from '~/common/ui/base/BtnPrimary.vue';
  import BedIcon from '~/common/ui/icons/listing/BedIcon.vue';
  import FitIcon from '~/common/ui/icons/listing/FitIcon.vue';
  import RoomsIcon from '~/common/ui/icons/listing/RoomsIcon.vue';
  import { formatDays, getRoomString, getWordWithProperEnding } from '~/common/lib/listing/utils';

  const { openListingCheckout } = useBookingCheckoutNavigation();

  const props = defineProps<{
    room: ManualRoomDataResponse;
  }>();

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

  const togglePrices = () => (showPrices.value = !showPrices.value);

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

  const formattedPricePeriods = computed(() => {
    if (!props.room.pricePeriods || props.room.pricePeriods.length === 0) return [];

    const { pricePeriods } = props.room;
    return pricePeriods
      .map(({ price, startDay, endDay, startMonth, endMonth }) => {
        const start = `${startDay} ${months[startMonth - 1]}`;
        const end = `${endDay} ${months[endMonth - 1]}`;
        const range = startMonth === endMonth ? `${start} - ${end}` : `${start} - ${end}`;
        return { price, range };
      })
      .sort((a, b) => {
        const aStartMonth = pricePeriods.find((p) => p.price === a.price)?.startMonth || 0;
        const bStartMonth = pricePeriods.find((p) => p.price === b.price)?.startMonth || 0;
        const aStartDay = pricePeriods.find((p) => p.price === a.price)?.startDay || 0;
        const bStartDay = pricePeriods.find((p) => p.price === b.price)?.startDay || 0;
        return aStartMonth - bStartMonth || aStartDay - bStartDay;
      });
  });

  const roomPhotos = computed<IPhoto[]>(() => {
    return props.room.photos.map((photo, index) => ({
      id: photo.id,
      index: photo.index,
      urlFull: photo.urlFull,
      urlMin: photo.urlMin,
      position: index,
    }));
  });
</script>

<template>
  <v-expansion-panel :key="room.id" tag="div">
    <v-expansion-panel-title>
      <div class="flex-1 w-full">
        <h3 class="room__title mb-1 text-lg font-semibold text-md3-onSurface">{{ room.name }}</h3>
        <div class="listing-chips">
          <div class="chip">
            <BedIcon />
            <span>
              {{ getWordWithProperEnding(room.places, 'место') }}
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
                <div class="price font-bold text-xl text-md3-primary">
                  {{ room.calculatedPrices?.totalPrice?.toLocaleString('ru-RU') }} ₽
                </div>
                <span class="order__price_info"
                  >Цена за {{ formatDays(room.calculatedPrices?.nightsCount) }}</span
                >
              </div>
            </div>
            <div class="flex gap-4 max-md:flex-col-reverse max-md:gap-2">
              <v-btn variant="tonal" class="order__btn"> Подробнее </v-btn>
              <BtnPrimary class="order__btn z-[100]" @click.stop="openListingCheckout(room.id)">
                Забронировать
              </BtnPrimary>
            </div>
          </div>
        </client-only>
      </div>
    </v-expansion-panel-title>

    <v-expansion-panel-text class="room-content">
      <div class="room__main">
        <client-only>
          <div class="w-[800px] max-[1100px]:w-full">
            <RoomPhotoSlider
              :manual-listing-photos="roomPhotos"
              source-type="MANUAL"
              :room-id="room.id"
            />
          </div>
        </client-only>
        <div class="p-4">
          <v-btn
            v-if="room.pricePeriods && room.pricePeriods.length > 0"
            variant="tonal"
            :prepend-icon="mdiCalendar"
            class="mt-2"
            @click="togglePrices"
          >
            <v-fade-transition mode="out-in">
              <span :key="showPrices ? 'open' : 'closed'">
                {{ showPrices ? 'Скрыть цены' : 'См. все цены' }}
              </span>
            </v-fade-transition>
          </v-btn>
          <v-scroll-y-transition>
            <div
              ref="priceContainer"
              :class="{ expanded: showPrices }"
              class="overflow-hidden max-h-0 transition-all duration-300 ease-in-out"
            >
              <v-table>
                <thead>
                  <tr>
                    <th class="text-left">Дата</th>
                    <th class="text-left">Цена</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="period of formattedPricePeriods" :key="period.range">
                    <td>{{ period.range }}</td>
                    <td>{{ period.price.toLocaleString('ru-RU') }} ₽</td>
                  </tr>
                </tbody>
              </v-table>
            </div>
          </v-scroll-y-transition>

          <div class="mt-6">
            <div class="">
              <InfoRow label="Кол-во осн. мест" :value="String(room.places)" />
              <InfoRow
                label="Кол-во доп. мест"
                :value="room.extraPlaces === null ? undefined : String(room.extraPlaces)"
              />
              <InfoRow v-if="room.area" label="Площадь" :value="`${room.area} м²`" />
            </div>
            <v-chip-group multiple column class="mt-4">
              <v-chip v-for="amenity of room.amenities" :key="amenity">{{ amenity }}</v-chip>
            </v-chip-group>
          </div>
        </div>
      </div>
    </v-expansion-panel-text>
  </v-expansion-panel>
</template>

<style scoped lang="scss">
  //.room-panels {
  //   margin-bottom: 16px;
  //
  //   :deep(.v-expansion-panel-title) {
  //      padding: 16px;
  //   }
  //
  //   :deep(.v-expansion-panel-text__wrapper) {
  //      padding: 0 16px 16px;
  //   }
  //}

  .chip {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    border-radius: 999px;
    @apply text-md3-onSurfaceVariant;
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
      color: #6a6d81 !important;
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
      color: #6a6d81;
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
    gap: 16px;
    margin-top: 12px;
  }
</style>
