<script setup lang="ts">
import { computed } from 'vue';
      import { LISTING_TYPE_OPTIONS } from '~/modules/Search/constants/listingTypes';
  import type { IFiltersInput } from '~/modules/Search/types/dto.types';
  import type { IFiltersResponse } from '~/modules/Search/types/response.types';

  const filters = defineModel<IFiltersInput>('filters', { required: true });

  const { options } = defineProps<{
    options: IFiltersResponse | null;
  }>();

  type ChipItem = {
    type: keyof IFiltersInput;
    id?: number | string;
    text: string;
  };

  function getNameById(
    list: Array<{ id: number | string; name: string }>,
    id: number | string,
  ): string {
    const item = list.find((i) => i.id === id);
    return item ? item.name : String(id);
  }

  const chips = computed<ChipItem[]>(() => {
    const items: ChipItem[] = [];

    const chosenFilters = filters.value;
    const init = options;

    if (chosenFilters.priceRange && init) {
      const defFrom = init.priceFrom ?? 0;
      const defTo = init.priceTo ?? 10000;
      if (chosenFilters.priceRange[0] !== defFrom || chosenFilters.priceRange[1] !== defTo) {
        items.push({
          type: 'priceRange',
          text: `Цена: ${chosenFilters.priceRange[0]} – ${chosenFilters.priceRange[1]} ₽`,
        });
      }
    }

    if (chosenFilters.minRoomCount !== null && chosenFilters.minRoomCount !== 1) {
      items.push({ type: 'minRoomCount', text: `Комнат: ${chosenFilters.minRoomCount}` });
    }

    if (chosenFilters.housingTypesId.length > 0 && init) {
      chosenFilters.housingTypesId.forEach((id) =>
        items.push({ type: 'housingTypesId', id, text: getNameById(init.housingTypes, id) }),
      );
    }

    if (chosenFilters.amenitiesId.length > 0 && init) {
      chosenFilters.amenitiesId.forEach((id) =>
        items.push({ type: 'amenitiesId', id, text: getNameById(init.amenities, id) }),
      );
    }

    if (chosenFilters.foodsId.length > 0 && init) {
      chosenFilters.foodsId.forEach((id) =>
        items.push({ type: 'foodsId', id, text: getNameById(init.foods, id) }),
      );
    }

    if (chosenFilters.infrastructureId.length > 0 && init) {
      chosenFilters.infrastructureId.forEach((id) =>
        items.push({ type: 'infrastructureId', id, text: getNameById(init.infrastructure, id) }),
      );
    }

    if (chosenFilters.listingTypes.length > 0) {
      chosenFilters.listingTypes.forEach((t) => {
        const name = LISTING_TYPE_OPTIONS.find((o) => o.value === t)?.name || t;
        items.push({ type: 'listingTypes', id: t, text: name });
      });
    }

    return items;
  });

  function resetFilterType<Type extends keyof IFiltersInput>(type: Type, id?: number | string) {
    const current = filters.value;

    if (type === 'priceRange') {
      filters.value = { ...current, priceRange: null };
      return;
    }

    if (type === 'minRoomCount') {
      filters.value = { ...current, minRoomCount: null };
      return;
    }

    if (type === 'listingTypes') {
      filters.value = {
        ...current,
        listingTypes: current.listingTypes.filter((value) => value !== id),
      };
      return;
    }

    const key = type as 'amenitiesId' | 'foodsId' | 'housingTypesId' | 'infrastructureId';
    filters.value = {
      ...current,
      [key]: current[key].filter((value) => value !== id),
    };
  }
</script>

<template>
  <div v-if="chips.length" class="flex flex-wrap gap-2">
    <UBadge
      v-for="chip in chips"
      :key="`${chip.type}:${chip.id ?? 'all'}`"
      color="primary"
      variant="outline"
      class="inline-flex items-center gap-1 pr-1"
    >
      {{ chip.text }}
      <button
        type="button"
        class="rounded p-0.5 text-secondary-500 hover:text-secondary-900"
        :aria-label="`Убрать ${chip.text}`"
        @click="resetFilterType(chip.type, chip.id)"
      >
        <UIcon name="i-lucide-x" class="size-3.5" />
      </button>
    </UBadge>
  </div>
</template>