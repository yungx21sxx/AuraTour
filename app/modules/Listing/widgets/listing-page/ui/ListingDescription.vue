<script setup lang="ts">
  import type { PricePeriodResponse } from '#shared/types/response/listing.response';
  import { mdiCalendar } from '@mdi/js';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import BedIcon from '~/common/ui/icons/listing/BedIcon.vue';
  import FitIcon from '~/common/ui/icons/listing/FitIcon.vue';
  import RoomsIcon from '~/common/ui/icons/listing/RoomsIcon.vue';
  import { getRoomString, getWordWithProperEnding } from '#shared/utils/wordForms';

  const { listing: listingState } = useListing();
  const listing = computed(() => {
    const currentListing = listingState.value;
    if (!currentListing) {
      throw new Error('Описание объекта недоступно');
    }

    return currentListing;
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
  ] as const;

  type FormattedPricePeriod = {
    price: number;
    range: string;
    startMonth: number;
    startDay: number;
  };

  const formattedPricePeriods = computed<FormattedPricePeriod[]>(() => {
    if (listing.value.isHotelType && listing.value.pricePeriods.length === 0) {
      return [];
    }

    const { pricePeriods } = listing.value;
    return pricePeriods
      .map(({ price, startDay, endDay, startMonth, endMonth }: PricePeriodResponse) => {
        const start = `${startDay} ${months[startMonth - 1]}`;
        const end = `${endDay} ${months[endMonth - 1]}`;
        return {
          price,
          range: `${start} - ${end}`,
          startMonth,
          startDay,
        };
      })
      .sort((a, b) => {
        return a.startMonth - b.startMonth || a.startDay - b.startDay;
      });
  });
  const showPrices = ref(false);
  const priceContainer = ref<HTMLElement | null>(null);
  const togglePrices = () => (showPrices.value = !showPrices.value);
  watch(showPrices, async (newValue) => {
    await nextTick(); // Ждём обновления DOM
    if (!priceContainer.value) {
      return;
    }

    if (newValue) {
      priceContainer.value.style.maxHeight = priceContainer.value.scrollHeight + 'px';
    } else {
      priceContainer.value.style.maxHeight = '0px';
    }
  });

  const showFull = ref(false);
  const isTruncatable = ref(false);

  const toggle = () => {
    showFull.value = !showFull.value;
  };

  onMounted(() => {
    checkHeight();
  });

  watch(
    () => listing.value.description,
    () => {
      showFull.value = false;
      nextTick(checkHeight);
    },
  );

  function checkHeight() {
    const el = document.querySelector<HTMLElement>('#descriptionRef');
    if (el) {
      // Условие: больше 6 строк текста (примерно 6 * line-height)
      isTruncatable.value = el.scrollHeight > 200;
    }
  }

  // Вычисляемое свойство для отображения информации о дополнительных местах
  const extraPlacesInfo = computed(() => {
    const { extraPlacesCount, extraPlacePrice, extraPlaceFreeAge } = listing.value;

    // Если хотя бы одно из полей отсутствует, не отображаем информацию
    if (extraPlacesCount === null || extraPlacePrice === null || extraPlaceFreeAge === null) {
      return null;
    }

    let result = `${getWordWithProperEnding(extraPlacesCount, 'дополнительное место')}`;

    if (extraPlacePrice > 0) {
      result += ` за ${extraPlacePrice.toLocaleString('ru-RU')} ₽`;
    }

    if (extraPlaceFreeAge > 0) {
      result += `, дети до ${getWordWithProperEnding(extraPlaceFreeAge, 'год')} бесплатно`;
    }

    return result;
  });
</script>

<template>
  <div class="info mt-6">
    <h2 class="info__title">Описание</h2>
    <div v-if="!listing.isHotelType" class="info__chips">
      <div v-if="listing.places" class="chip">
        <BedIcon />
        <span>
          {{ getWordWithProperEnding(listing.places, 'место') }}
        </span>
      </div>
      <!-- Добавляем информацию о дополнительных местах -->

      <div v-if="listing.area" class="chip">
        <FitIcon />
        <span> {{ listing.area }} м<sup>2</sup> </span>
      </div>
      <div v-if="listing.roomCount" class="chip">
        <RoomsIcon />
        <span>
          {{ getRoomString(listing.roomCount) }}
        </span>
      </div>
      <template v-if="listing.flatProperties">
        <div class="chip">
          <span>
            Этаж: {{ listing.flatProperties.floor }} из {{ listing.flatProperties.maxFloor }}
          </span>
        </div>
        <div v-if="listing.flatProperties.elevator" class="chip">
          <span> Есть лифт </span>
        </div>
      </template>
    </div>

    <p
      id="descriptionRef"
      class="info__text text-md3-onSurfaceVariant mb-6 mt-4"
      style="white-space: pre-wrap"
      :class="{ 'info__text--collapsed': !showFull && isTruncatable }"
    >
      {{ listing.description }}
    </p>
    <v-alert v-if="extraPlacesInfo" type="info" color="primary" :text="extraPlacesInfo"></v-alert>
    <button v-if="isTruncatable" class="read-more-button text-md3-primary mb-4" @click="toggle">
      {{ showFull ? 'Скрыть' : 'Показать ещё' }}
    </button>

    <div class="info__amenities mt-4">
      <h3 class="info__subtitle">Какие удобства вас ждут</h3>
      <v-chip-group column>
        <v-chip v-for="amenity of listing.amenities" :key="amenity" variant="outlined">{{
          amenity
        }}</v-chip>
      </v-chip-group>
    </div>
    <div v-if="listing.infrastructure.length > 0" class="info__amenities mt-4">
      <h3 class="info__subtitle">Инфраструктура</h3>
      <v-chip-group column>
        <v-chip
          v-for="infrastructure of listing.infrastructure"
          :key="infrastructure"
          variant="outlined"
        >
          {{ infrastructure }}
        </v-chip>
      </v-chip-group>
    </div>
    <div v-if="listing.food.length > 0" class="info__food mt-4">
      <h3 class="info__subtitle">Питание</h3>
      <v-chip-group column>
        <v-chip v-for="food of listing.food" :key="food" variant="outlined">{{ food }}</v-chip>
      </v-chip-group>
      <div v-if="listing.foodDescription" class="info__text">
        <v-alert type="info" class="mt-4" color="primary" variant="outlined">
          <template #text>
            <p style="white-space: pre-wrap">{{ listing.foodDescription }}</p>
          </template>
        </v-alert>
      </div>
      <div v-if="!listing.isHotelType && listing.pricePeriods.length > 0" class="mt-4 mb-6">
        <v-btn
          variant="tonal"
          :prepend-icon="mdiCalendar"
          style="margin-top: 8px"
          @click="togglePrices"
        >
          <v-fade-transition mode="out-in">
            <span :key="showPrices ? 'expanded' : 'collapsed'">{{
              showPrices ? 'Скрыть цены' : 'См. все цены'
            }}</span>
          </v-fade-transition>
        </v-btn>

        <v-scroll-y-transition>
          <div
            ref="priceContainer"
            :class="{ expanded: showPrices }"
            style="overflow: hidden; max-height: 0; transition: max-height 0.3s ease-in-out"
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
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .info__chips {
    @apply my-4 flex flex-wrap gap-3;
  }

  .chip {
    @apply flex items-center gap-2 px-3 py-1.5 rounded-full text-md3-onSurface text-sm border
	border-md3-outline bg-transparent;
    border: 1px solid #4f525a;
  }

  .info__text--collapsed {
    max-height: 200px;
    overflow: hidden;
    position: relative;
    mask-image: linear-gradient(to bottom, black 60%, transparent 100%);
  }

  .read-more-button {
    background: none;
    border: none;
    cursor: pointer;
    font-weight: 500;
    padding: 0;
  }
</style>
