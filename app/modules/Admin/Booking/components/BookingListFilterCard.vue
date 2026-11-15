<script setup lang="ts">
  import { mdiChevronRight } from '@mdi/js';
  import type { BookingSourceType, BookingStatus } from '#shared/types/response/booking.response';
  import type { IListingTypeSearchItem } from '#shared/types/response/search.response';
  import {
    sortOptions,
    sourceOptions,
    statusOptions,
  } from '~/modules/Admin/Booking/model/bookingList.constants';
  import type {
    ManagerFilterValue,
    ManagerOption,
  } from '~/modules/Admin/Booking/model/bookingList.types';
  import { computed } from 'vue';

  const props = defineProps<{
    activeFilterCount: number;
    cityOptions: { id: number; cityName: string }[];
    managerOptions: ManagerOption[];
    housingTypeOptions: IListingTypeSearchItem[];
    isToday: boolean;
    isWeek: boolean;
    showClose?: boolean;
  }>();

  const cityId = defineModel<number | null>('cityId', { required: true });
  const managerId = defineModel<ManagerFilterValue | null>('managerId', { required: true });
  const housingTypeId = defineModel<number | null>('housingTypeId', { required: true });
  const source = defineModel<BookingSourceType | null>('source', { required: true });
  const sort = defineModel<string>('sort', { required: true });
  const statuses = defineModel<BookingStatus[]>('statuses', { required: true });
  const checkInFrom = defineModel<string>('checkInFrom', { required: true });
  const checkInTo = defineModel<string>('checkInTo', { required: true });

  const emit = defineEmits<{
    close: [];
    reset: [];
    range: [startOffset: number, endOffset: number];
  }>();

  const rangeValue = computed(() => {
    if (props.isToday) return 'today';
    if (props.isWeek) return 'week';
    return undefined;
  });

  function isStatusChecked(value: BookingStatus | null) {
    return value !== null && statuses.value.includes(value);
  }

  function toggleStatus(value: BookingStatus | null, checked: boolean | null) {
    if (!value) return;

    statuses.value = checked
      ? [...new Set([...statuses.value, value])]
      : statuses.value.filter((status) => status !== value);
  }

  function onRange(value: unknown) {
    if (value === 'today') emit('range', 0, 0);
    if (value === 'week') emit('range', 0, 6);
  }
</script>

<template>
  <v-card border flat rounded="lg">
    <div class="flex items-center gap-2 px-4 pb-2 pt-4">
      <p class="m-0 text-base font-semibold text-md3-onSurface">Фильтры</p>
      <v-spacer />
      <v-btn
        variant="text"
        color="primary"
        :disabled="activeFilterCount === 0"
        @click="emit('reset')"
      >
        Сбросить
      </v-btn>
      <v-btn
        v-if="showClose"
        :icon="mdiChevronRight"
        variant="text"
        aria-label="Свернуть фильтры"
        @click="emit('close')"
      />
    </div>

    <div class="flex flex-col gap-5 px-4 pb-4">
      <div>
        <p class="mb-2 mt-0 text-sm font-semibold text-md3-primary">Статус</p>
        <div class="flex flex-col">
          <v-checkbox
            v-for="option in statusOptions"
            :key="option.label"
            :model-value="isStatusChecked(option.value)"
            :label="option.label"
            color="primary"
            density="compact"
            hide-details
            @update:model-value="toggleStatus(option.value, $event)"
          />
        </div>
      </div>

      <div>
        <p class="mb-2 mt-0 text-sm font-semibold text-md3-primary">Заезд</p>
        <div class="grid grid-cols-2 gap-2">
          <v-text-field
            v-model="checkInFrom"
            type="date"
            label="С"
            density="compact"
            hide-details
            clearable
          />
          <v-text-field
            v-model="checkInTo"
            type="date"
            label="По"
            density="compact"
            hide-details
            clearable
          />
        </div>
        <v-btn-toggle
          :model-value="rangeValue"
          class="mt-3"
          color="primary"
          density="compact"
          divided
          variant="outlined"
          @update:model-value="onRange"
        >
          <v-btn value="today">Сегодня</v-btn>
          <v-btn value="week">7 дней</v-btn>
        </v-btn-toggle>
      </div>

      <div class="flex flex-col gap-3">
        <v-autocomplete
          v-model="cityId"
          :items="cityOptions"
          item-title="cityName"
          item-value="id"
          label="Город"
          density="compact"
          hide-details
          clearable
        />
        <v-select
          v-model="managerId"
          :items="managerOptions"
          item-title="fullName"
          item-value="id"
          label="Менеджер"
          density="compact"
          hide-details
          clearable
        />
        <v-select
          v-model="housingTypeId"
          :items="housingTypeOptions"
          item-title="name"
          item-value="id"
          label="Тип жилья"
          density="compact"
          hide-details
          clearable
        />
        <v-select
          v-model="source"
          :items="sourceOptions"
          item-title="label"
          item-value="value"
          label="Тип объекта"
          density="compact"
          hide-details
          clearable
        />
        <v-select
          v-model="sort"
          :items="sortOptions"
          item-title="label"
          item-value="value"
          label="Сортировка"
          density="compact"
          hide-details
        />
      </div>
    </div>
  </v-card>
</template>
