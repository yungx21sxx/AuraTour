<script setup lang="ts">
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

  const cityItems = computed(() =>
    props.cityOptions.map((city) => ({ label: city.cityName, value: city.id })),
  );
  const managerItems = computed(() =>
    props.managerOptions.map((manager) => ({ label: manager.fullName, value: manager.id })),
  );
  const housingTypeItems = computed(() =>
    props.housingTypeOptions.map((type) => ({ label: type.name, value: type.id })),
  );

  function isStatusChecked(value: BookingStatus | null) {
    return value !== null && statuses.value.includes(value);
  }

  function toggleStatus(value: BookingStatus | null, checked: boolean | null) {
    if (!value) return;

    statuses.value = checked
      ? [...new Set([...statuses.value, value])]
      : statuses.value.filter((status) => status !== value);
  }

  function onStatus(value: BookingStatus | null, checked: boolean | 'indeterminate') {
    if (checked === 'indeterminate') {
      toggleStatus(value, null);
      return;
    }
    toggleStatus(value, checked);
  }

  function onRange(value: unknown) {
    if (value === 'today') emit('range', 0, 0);
    if (value === 'week') emit('range', 0, 6);
  }
</script>

<template>
  <div class="rounded-lg border border-neutral-200 bg-white">
    <div class="flex items-center gap-2 px-4 pb-2 pt-4">
      <p class="m-0 text-base font-semibold text-secondary-900">Фильтры</p>
      <div class="flex-1" />
      <UButton
        type="button"
        variant="ghost"
        color="primary"
        :disabled="activeFilterCount === 0"
        @click="emit('reset')"
      >
        Сбросить
      </UButton>
      <UButton
        v-if="showClose"
        type="button"
        color="neutral"
        variant="ghost"
        square
        aria-label="Свернуть фильтры"
        @click="emit('close')"
      >
        <UIcon name="i-lucide-chevron-right" class="size-6" />
      </UButton>
    </div>

    <div class="flex flex-col gap-5 px-4 pb-4">
      <div>
        <p class="mb-2 mt-0 text-sm font-semibold text-primary-700">Статус</p>
        <div class="flex flex-col">
          <UCheckbox
            v-for="option in statusOptions"
            :key="option.label"
            :model-value="isStatusChecked(option.value)"
            :label="option.label"
            color="primary"
            @update:model-value="onStatus(option.value, $event)"
          />
        </div>
      </div>

      <div>
        <p class="mb-2 mt-0 text-sm font-semibold text-primary-700">Заезд</p>
        <div class="grid grid-cols-2 gap-2">
          <UFormField label="С" class="min-w-0">
            <UInput v-model="checkInFrom" type="date" class="w-full">
              <template v-if="checkInFrom" #trailing>
                <UButton
                  type="button"
                  color="neutral"
                  variant="ghost"
                  square
                  size="xs"
                  aria-label="Очистить"
                  @click="checkInFrom = ''"
                >
                  <UIcon name="i-lucide-x" class="size-4" />
                </UButton>
              </template>
            </UInput>
          </UFormField>
          <UFormField label="По" class="min-w-0">
            <UInput v-model="checkInTo" type="date" class="w-full">
              <template v-if="checkInTo" #trailing>
                <UButton
                  type="button"
                  color="neutral"
                  variant="ghost"
                  square
                  size="xs"
                  aria-label="Очистить"
                  @click="checkInTo = ''"
                >
                  <UIcon name="i-lucide-x" class="size-4" />
                </UButton>
              </template>
            </UInput>
          </UFormField>
        </div>
        <div class="mt-3 flex gap-2">
          <UButton
            type="button"
            size="sm"
            color="primary"
            :variant="rangeValue === 'today' ? 'solid' : 'outline'"
            @click="onRange('today')"
          >
            Сегодня
          </UButton>
          <UButton
            type="button"
            size="sm"
            color="primary"
            :variant="rangeValue === 'week' ? 'solid' : 'outline'"
            @click="onRange('week')"
          >
            7 дней
          </UButton>
        </div>
      </div>

      <div class="flex flex-col gap-3">
        <UFormField label="Город" class="w-full">
          <USelectMenu
            v-model="cityId"
            :items="cityItems"
            value-key="value"
            label-key="label"
            clear
            class="w-full"
          />
        </UFormField>
        <UFormField label="Менеджер" class="w-full">
          <USelectMenu
            v-model="managerId"
            :items="managerItems"
            value-key="value"
            label-key="label"
            :search-input="false"
            clear
            class="w-full"
          />
        </UFormField>
        <UFormField label="Тип жилья" class="w-full">
          <USelectMenu
            v-model="housingTypeId"
            :items="housingTypeItems"
            value-key="value"
            label-key="label"
            :search-input="false"
            clear
            class="w-full"
          />
        </UFormField>
        <UFormField label="Тип объекта" class="w-full">
          <USelectMenu
            v-model="source"
            :items="sourceOptions"
            value-key="value"
            label-key="label"
            :search-input="false"
            clear
            class="w-full"
          />
        </UFormField>
        <UFormField label="Сортировка" class="w-full">
          <USelect
            v-model="sort"
            :items="sortOptions"
            value-key="value"
            label-key="label"
            class="w-full"
          />
        </UFormField>
      </div>
    </div>
  </div>
</template>
