<script setup lang="ts">
  import { computed } from 'vue';
  import useFilters from '~/modules/Search/composables/useFilters';
  import { LISTING_TYPE_OPTIONS } from '~/modules/Search/constants/listingTypes';
  import type { IFiltersInput } from '~/modules/Search/types/dto.types';

  const { chosenFilters, filtersInitData, resetFilters } = useFilters();

  type ChipItem = {
    type: keyof IFiltersInput;
    id?: number | 'ALEAN' | 'MANUAL';
    text: string;
  };

  function getNameById(list: Array<{ id: number; name: string }>, id: number): string {
    const item = list.find((i) => i.id === id);
    return item ? item.name : String(id);
  }

  const chips = computed<ChipItem[]>(() => {
    const items: ChipItem[] = [];

    const filters = chosenFilters.value;
    const init = filtersInitData.value;

    if (filters.priceRange && init) {
      const defFrom = init.priceFrom ?? 0;
      const defTo = init.priceTo ?? 10000;
      if (filters.priceRange[0] !== defFrom || filters.priceRange[1] !== defTo) {
        items.push({
          type: 'priceRange',
          text: `Цена: ${filters.priceRange[0]} – ${filters.priceRange[1]} ₽`,
        });
      }
    }

    if (filters.minRoomCount !== null && filters.minRoomCount !== 1) {
      items.push({ type: 'minRoomCount', text: `Комнат: ${filters.minRoomCount}` });
    }

    if (filters.housingTypesId.length > 0 && init) {
      filters.housingTypesId.forEach((id) =>
        items.push({ type: 'housingTypesId', id, text: getNameById(init.housingTypes, id) }),
      );
    }

    if (filters.amenitiesId.length > 0 && init) {
      filters.amenitiesId.forEach((id) =>
        items.push({ type: 'amenitiesId', id, text: getNameById(init.amenities, id) }),
      );
    }

    if (filters.foodsId.length > 0 && init) {
      filters.foodsId.forEach((id) =>
        items.push({ type: 'foodsId', id, text: getNameById(init.foods, id) }),
      );
    }

    if (filters.infrastructureId.length > 0 && init) {
      filters.infrastructureId.forEach((id) =>
        items.push({ type: 'infrastructureId', id, text: getNameById(init.infrastructure, id) }),
      );
    }

    if (filters.listingTypes.length > 0) {
      filters.listingTypes.forEach((t) => {
        const name = LISTING_TYPE_OPTIONS.find((o) => o.value === t)?.name || t;
        items.push({ type: 'listingTypes', id: t, text: name });
      });
    }

    return items;
  });

  function resetFilterType<Type extends keyof IFiltersInput>(
    type: Type,
    id?: number | 'ALEAN' | 'MANUAL',
  ) {
    const filters = chosenFilters.value;
    const init = filtersInitData.value;

    if (type === 'priceRange') {
      filters.priceRange = [init.priceFrom ?? 0, init.priceTo ?? 10000];
      return;
    }

    if (type === 'minRoomCount') {
      filters.minRoomCount = 1;
      return;
    }

    if (type === 'listingTypes') {
      filters.listingTypes = filters.listingTypes.filter((v) => v !== id);
      return;
    }

    const key = type as 'amenitiesId' | 'foodsId' | 'housingTypesId' | 'infrastructureId';
    filters[key] = filters[key].filter((v) => v !== id);
  }
</script>

<template>
  <div>
    <v-chip-group v-if="chips.length" column class="flex flex-wrap gap-2">
      <v-chip
        v-for="chip in chips"
        :key="`${chip.type}:${chip.id ?? 'all'}`"
        class="mr-1 mb-2"
        color="primary"
        variant="outlined"
        closable
        @click:close="resetFilterType(chip.type, chip.id)"
      >
        {{ chip.text }}
      </v-chip>
    </v-chip-group>
  </div>
</template>

<style scoped lang="scss"></style>
