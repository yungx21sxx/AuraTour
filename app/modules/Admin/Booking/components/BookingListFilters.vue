<script setup lang="ts">
  import type { BookingSourceType, BookingStatus } from '#shared/types/response/booking.response';
  import type { IListingTypeSearchItem } from '#shared/types/response/search.response';
  import { useMediaQuery } from '@vueuse/core';
  import BookingListFilterCard from '~/modules/Admin/Booking/components/BookingListFilterCard.vue';
  import type {
    ManagerFilterValue,
    ManagerOption,
  } from '~/modules/Admin/Booking/model/bookingList.types';

  defineProps<{
    open: boolean;
    activeFilterCount: number;
    cityOptions: { id: number; cityName: string }[];
    managerOptions: ManagerOption[];
    housingTypeOptions: IListingTypeSearchItem[];
    isToday: boolean;
    isWeek: boolean;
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

  const lgAndUp = useMediaQuery('(min-width: 1280px)');

  function onDrawer(value: boolean) {
    if (!value) emit('close');
  }
</script>

<template>
  <aside v-if="lgAndUp && open" class="sticky top-0 w-80 shrink-0">
    <BookingListFilterCard
      v-model:city-id="cityId"
      v-model:manager-id="managerId"
      v-model:housing-type-id="housingTypeId"
      v-model:source="source"
      v-model:sort="sort"
      v-model:statuses="statuses"
      v-model:check-in-from="checkInFrom"
      v-model:check-in-to="checkInTo"
      show-close
      :active-filter-count="activeFilterCount"
      :city-options="cityOptions"
      :manager-options="managerOptions"
      :housing-type-options="housingTypeOptions"
      :is-today="isToday"
      :is-week="isWeek"
      @close="emit('close')"
      @reset="emit('reset')"
      @range="(start, end) => emit('range', start, end)"
    />
  </aside>

  <USlideover
    v-else-if="!lgAndUp"
    :open="open"
    side="right"
    title="Фильтры"
    :ui="{ content: 'w-[340px] max-w-[100vw]' }"
    @update:open="onDrawer"
  >
    <template #content>
      <div class="h-full overflow-y-auto p-4">
        <BookingListFilterCard
          v-model:city-id="cityId"
          v-model:manager-id="managerId"
          v-model:housing-type-id="housingTypeId"
          v-model:source="source"
          v-model:sort="sort"
          v-model:statuses="statuses"
          v-model:check-in-from="checkInFrom"
          v-model:check-in-to="checkInTo"
          show-close
          :active-filter-count="activeFilterCount"
          :city-options="cityOptions"
          :manager-options="managerOptions"
          :housing-type-options="housingTypeOptions"
          :is-today="isToday"
          :is-week="isWeek"
          @close="emit('close')"
          @reset="emit('reset')"
          @range="(start, end) => emit('range', start, end)"
        />
      </div>
    </template>
  </USlideover>
</template>
