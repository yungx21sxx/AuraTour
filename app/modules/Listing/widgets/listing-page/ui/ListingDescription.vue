<script setup lang="ts">
  import type { PricePeriodResponse } from '#shared/types/response/listing.response';
  import useListing from '~/modules/Listing/entities/listing/model/useListing';
  import { getRoomString, getWordWithProperEnding } from '#shared/utils/wordForms';
  import VTitle from '~/common/ui/base/VTitle.vue';
  import { chipIcon } from '~/modules/Listing/widgets/listing-page/lib/chipIcons';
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

  const factChips = computed(() => {
    const current = listing.value;
    if (current.isHotelType) return [];

    const chips: { key: string; icon: string; label: string }[] = [];
    if (current.places) {
      chips.push({
        key: 'places',
        icon: 'i-lucide-bed',
        label: getWordWithProperEnding(current.places, 'место'),
      });
    }
    if (current.area) {
      chips.push({ key: 'area', icon: 'i-lucide-ruler', label: `${current.area} м²` });
    }
    if (current.roomCount) {
      chips.push({
        key: 'rooms',
        icon: 'i-lucide-door-open',
        label: getRoomString(current.roomCount),
      });
    }
    if (current.flatProperties) {
      chips.push({
        key: 'floor',
        icon: 'i-lucide-layers',
        label: `Этаж: ${current.flatProperties.floor} из ${current.flatProperties.maxFloor}`,
      });
      if (current.flatProperties.elevator) {
        chips.push({ key: 'elevator', icon: 'i-lucide-arrow-up-down', label: 'Есть лифт' });
      }
    }
    return chips;
  });
</script>

<template>
  <div class="mt-6">
    <VTitle title="Описание" align="left" />
    <div v-if="factChips.length" class="mt-4 mb-4 flex flex-wrap gap-3">
      <div
        v-for="chip in factChips"
        :key="chip.key"
        class="inline-flex items-center gap-2 rounded-full border border-secondary-600 px-3 py-1.5 text-sm text-secondary-900"
      >
        <UIcon :name="chip.icon" class="size-4 shrink-0 text-primary-700" />
        <span>{{ chip.label }}</span>
      </div>
    </div>

    <p
      id="descriptionRef"
      class="mt-4 mb-6 text-sm leading-6 whitespace-pre-wrap text-secondary-500"
      :class="
        !showFull &&
        isTruncatable &&
        'max-h-[200px] overflow-hidden [mask-image:linear-gradient(to_bottom,black_60%,transparent)]'
      "
    >
      {{ listing.description }}
    </p>
    <UAlert v-if="extraPlacesInfo" color="info" variant="subtle" :description="extraPlacesInfo" />
    <button
      v-if="isTruncatable"
      type="button"
      class="mb-4 cursor-pointer border-0 bg-transparent p-0 font-medium text-primary-700"
      @click="toggle"
    >
      {{ showFull ? 'Скрыть' : 'Показать ещё' }}
    </button>

    <div class="mt-4">
      <h3 class="mb-3 text-base font-semibold text-secondary-900">Какие удобства вас ждут</h3>
      <div class="flex flex-wrap gap-2">
        <span
          v-for="amenity of listing.amenities"
          :key="amenity"
          class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 px-3 text-sm font-medium text-secondary-900"
        >
          <UIcon :name="chipIcon(amenity)" class="size-4 shrink-0 text-primary-700" />
          {{ amenity }}
        </span>
      </div>
    </div>
    <div v-if="listing.infrastructure.length > 0" class="mt-4">
      <h3 class="mb-3 text-base font-semibold text-secondary-900">Инфраструктура</h3>
      <div class="flex flex-wrap gap-2">
        <span
          v-for="infrastructure of listing.infrastructure"
          :key="infrastructure"
          class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 px-3 text-sm font-medium text-secondary-900"
        >
          <UIcon :name="chipIcon(infrastructure)" class="size-4 shrink-0 text-primary-700" />
          {{ infrastructure }}
        </span>
      </div>
    </div>
    <div v-if="listing.food.length > 0" class="mt-4">
      <h3 class="mb-3 text-base font-semibold text-secondary-900">Питание</h3>
      <div class="flex flex-wrap gap-2">
        <span
          v-for="food of listing.food"
          :key="food"
          class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-300 px-3 text-sm font-medium text-secondary-900"
        >
          <UIcon :name="chipIcon(food)" class="size-4 shrink-0 text-primary-700" />
          {{ food }}
        </span>
      </div>
      <UAlert
        v-if="listing.foodDescription"
        title="Описание питания"
        :description="listing.foodDescription"
        class="mt-4"
        variant="subtle"
      />
    </div>
    <div v-if="!listing.isHotelType && listing.pricePeriods.length > 0" class="mt-4 mb-6">
      <UButton color="neutral" variant="soft" class="mt-2" @click="togglePrices">
        <template #leading>
          <UIcon name="i-lucide-calendar" class="size-[18px]" />
        </template>
        {{ showPrices ? 'Скрыть цены' : 'См. все цены' }}
      </UButton>
      <div
        ref="priceContainer"
        class="max-h-0 overflow-hidden transition-all duration-300 ease-in-out"
      >
        <table class="mt-2 w-full text-left text-sm">
          <thead>
            <tr class="border-b border-neutral-300">
              <th class="py-2 pr-4 font-medium">Дата</th>
              <th class="py-2 font-medium">Цена</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="period of formattedPricePeriods"
              :key="period.range"
              class="border-b border-neutral-200"
            >
              <td class="py-2 pr-4">{{ period.range }}</td>
              <td class="py-2">{{ period.price.toLocaleString('ru-RU') }} ₽</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
