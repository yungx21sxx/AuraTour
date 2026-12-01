<script setup lang="ts">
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

  const roomCountItems = [
    { label: 'Неважно', value: 1 },
    { label: '2 и более', value: 2 },
    { label: '3 и более', value: 3 },
    { label: '4 и более', value: 4 },
  ];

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
  <UForm v-if="options" class="flex flex-col" aria-label="Фильтры">
    <section class="border-b border-neutral-200 pb-4">
      <h3 class="mb-3 text-sm font-semibold text-secondary-900">
        {{ isTours ? 'Общая цена, руб' : 'Цена за ночь, руб' }}
      </h3>
      <div v-if="priceInputsValues" class="flex flex-col gap-3">
        <div class="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
          <UInput
            v-model.number="priceInputsValues[0]"
            type="number"
            aria-label="Минимальная цена"
           
          />
          <span class="text-sm text-secondary-400" aria-hidden="true">—</span>
          <UInput
            v-model.number="priceInputsValues[1]"
            type="number"
            aria-label="Максимальная цена"
          
          />
        </div>
        <USlider
          v-model="priceInputsValues"
          :max="options.priceTo as number"
          :min="options.priceFrom as number"
          :step="1"
          color="primary"
          size="sm"
          aria-label="Диапазон цены"
        />
      </div>
      <USkeleton v-else class="h-16 w-full rounded-lg" />
    </section>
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
    <section class="py-3">
      <button
        type="button"
        class="mb-1 flex w-full items-center justify-between gap-3 py-1 text-left"
        :aria-expanded="showRoomCountFilters"
        @click="showRoomCountFilters = !showRoomCountFilters"
      >
        <span class="text-sm font-semibold text-secondary-900">Количество комнат</span>
        <UIcon
          name="i-lucide-chevron-down"
          class="size-[18px] shrink-0 text-secondary-400 transition-transform"
          :class="showRoomCountFilters ? 'rotate-180' : ''"
        />
      </button>
      <URadioGroup
        v-show="showRoomCountFilters"
        :model-value="filters.minRoomCount ?? undefined"
        :items="roomCountItems"
        color="primary"
        size="sm"
        aria-label="Количество комнат"
        :disabled="roomFiltersDisable"
        @update:model-value="setMinRoomCount"
      />
    </section>
  </UForm>
</template>