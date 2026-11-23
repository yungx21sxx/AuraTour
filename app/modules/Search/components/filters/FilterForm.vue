<script setup lang="ts">
  import { mdiChevronDown, mdiChevronUp } from '@mdi/js';
  import { useAuthUser } from '~/common/auth/useAuthUser';
  import FilterCheckBoxes from '~/modules/Search/components/filters/FilterCheckBoxes.vue';
  import { isRoomFilterDisabled } from '~/modules/Search/constants/listingTypes';
  import { useSearchStore } from '~/modules/Search/stores/useSearchStore';
  import type { IFiltersInput } from '~/modules/Search/types/dto.types';
  import type { IFilterProperty, IFiltersResponse } from '~/modules/Search/types/response.types';

  const filters = defineModel<IFiltersInput>({ required: true });

  const { options } = defineProps<{
    options: IFiltersResponse | null;
  }>();

  const authUser = useAuthUser();
  const searchStore = useSearchStore();
  const isTours = computed(() => searchStore.catalogKind === 'tours');

  const isAdmin = computed(() => authUser.value && authUser.value.role === 'ADMIN');

  const showRoomCountFilters = ref(true);

  const roomFiltersDisable = computed(() => isRoomFilterDisabled(filters.value.housingTypesId));

  const priceInputsValues = computed<[number, number] | null>({
    get() {
      if (!options || options.priceFrom === null || options.priceTo === null) {
        return null;
      }

      return [
        filters.value.priceRange?.[0] ?? options.priceFrom,
        filters.value.priceRange?.[1] ?? options.priceTo,
      ];
    },
    set(newValue) {
      filters.value = { ...filters.value, priceRange: newValue };
    },
  });

  function setIds(
    key: 'amenitiesId' | 'foodsId' | 'housingTypesId' | 'infrastructureId',
    value: number[] | string[] | undefined,
  ) {
    filters.value = { ...filters.value, [key]: (value ?? []) as number[] };
  }

  function setListingTypes(value: number[] | string[] | undefined) {
    filters.value = {
      ...filters.value,
      listingTypes: (value ?? []) as IFiltersInput['listingTypes'],
    };
  }

  function setMinRoomCount(value: number | null) {
    filters.value = { ...filters.value, minRoomCount: value };
  }

  const listingTypes: IFilterProperty[] = [
    {
      id: 'ALEAN',
      value: 'ALEAN',
      name: 'Алеан',
      count: 1,
    },
    {
      id: 'MANUAL',
      value: 'MANUAL',
      name: 'Наши',
      count: 1,
    },
  ];
</script>

<template>
  <form v-if="options" class="filters" aria-label="Фильтры">
    <div class="filters__price filter">
      <span class="filter__title text-md3-primary">
        {{ isTours ? 'Общая цена, руб' : 'Цена за ночь, руб' }}
      </span>
      <div v-if="priceInputsValues">
        <div class="filter__range">
          <v-text-field
            v-model="priceInputsValues[0]"
            hide-details
            single-line
            type="number"
            density="compact"
            aria-label="Минимальная цена"
            :elevation="0"
          ></v-text-field>
          <v-text-field
            v-model="priceInputsValues[1]"
            hide-details
            single-line
            type="number"
            density="compact"
            aria-label="Максимальная цена"
            :elevation="0"
          ></v-text-field>
        </div>
        <v-range-slider
          v-model="priceInputsValues"
          :max="options.priceTo as number"
          :min="options.priceFrom as number"
          :step="1"
          hide-details
          color="primary"
          aria-label="price range"
          class="align-center"
          density="compact"
        >
        </v-range-slider>
      </div>
      <div v-else>
        <div>
          <v-skeleton-loader type="" height="80px" block width="100%" />
        </div>
      </div>
    </div>
    <FilterCheckBoxes
      v-if="isAdmin"
      :model-value="filters.listingTypes"
      title="Источник"
      :variants="listingTypes"
      @update:model-value="setListingTypes"
    />
    <FilterCheckBoxes
      :model-value="filters.housingTypesId"
      title="Типы жилья"
      :variants="options.housingTypes"
      @update:model-value="setIds('housingTypesId', $event)"
    />
    <FilterCheckBoxes
      :model-value="filters.foodsId"
      title="Питание"
      :variants="options.foods"
      @update:model-value="setIds('foodsId', $event)"
    />
    <FilterCheckBoxes
      :model-value="filters.infrastructureId"
      title="Инфраструктура"
      :variants="options.infrastructure"
      @update:model-value="setIds('infrastructureId', $event)"
    />
    <FilterCheckBoxes
      :model-value="filters.amenitiesId"
      title="Удобства"
      :variants="options.amenities"
      @update:model-value="setIds('amenitiesId', $event)"
    />
    <div class="filters__title">
      <span>Количество комнат</span>
      <v-btn
        :icon="showRoomCountFilters ? mdiChevronUp : mdiChevronDown"
        variant="text"
        aria-label="show"
        @click="showRoomCountFilters = !showRoomCountFilters"
      ></v-btn>
    </div>
    <v-expand-transition>
      <div v-show="showRoomCountFilters">
        <v-radio-group
          :model-value="filters.minRoomCount"
          aria-label="Количество комнат"
          class="filter__radio"
          :disabled="roomFiltersDisable"
          @update:model-value="setMinRoomCount"
        >
          <v-radio :value="1">
            <template #label> Неважно </template>
          </v-radio>
          <v-radio :value="2">
            <template #label> 2 и более </template>
          </v-radio>
          <v-radio :value="3">
            <template #label> 3 и более </template>
          </v-radio>
          <v-radio :value="4">
            <template #label> 4 и более </template>
          </v-radio>
        </v-radio-group>
      </div>
    </v-expand-transition>
  </form>
</template>

<style scoped lang="scss">
  .filters {
    width: 100%;

    &__title {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-right: -16px;
    }
  }

  strong {
    font-size: 14px;
  }

  .filter {
    margin-bottom: 8px;
    &__radio {
      margin-left: -8px;
    }
    &__range {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
      margin-bottom: 8px;
    }
    &__title {
      margin-bottom: 16px;
      font-weight: 600;
      display: block;
    }
  }
</style>
