<script setup lang="ts">
  import { mdiCalendarMonthOutline } from '@mdi/js';
  import { computed } from 'vue';
  import type { StatisticsDateRange } from '~/modules/Admin/Statistics/types/statistics.types';
  import DateRangePickModal from '~/common/ui/base/DateRangePickModal.vue';

  const props = defineProps<{
    datePickerModal: boolean;
    dateRange: StatisticsDateRange;
    formatDate: (date: Date | string) => string;
  }>();

  const emit = defineEmits<{
    'update:datePickerModal': [value: boolean];
    'update:dateRange': [value: StatisticsDateRange];
    reset: [];
  }>();

  const datePickerModalModel = computed({
    get: () => props.datePickerModal,
    set: (value: boolean) => emit('update:datePickerModal', value),
  });

  const dateRangeModel = computed({
    get: () => props.dateRange,
    set: (value: StatisticsDateRange) => emit('update:dateRange', value),
  });

  const calendarRange = computed({
    get: () => dateRangeModel.value as never,
    set: (value) => emit('update:dateRange', value as StatisticsDateRange),
  });

  const normalizedDateRange = computed(() => {
    const { start, end } = dateRangeModel.value;

    if (!start || !end) {
      return dateRangeModel.value;
    }

    return start <= end ? dateRangeModel.value : { start: end, end: start };
  });
</script>

<template>
  <div class="statistics-date-filter mt-8">
    <button
      type="button"
      class="flex w-full items-center gap-4 rounded-3xl border border-slate-200 bg-white px-4 py-4 text-left shadow-sm transition-all duration-200 hover:border-slate-300 hover:shadow-md"
      @click="datePickerModalModel = true"
    >
      <div
        class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-700"
      >
        <v-icon :icon="mdiCalendarMonthOutline" size="22"></v-icon>
      </div>

      <div class="min-w-0 flex-1">
        <div class="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Период статистики
        </div>
        <div
          v-if="normalizedDateRange.start && normalizedDateRange.end"
          class="mt-1 truncate text-base font-semibold text-slate-900"
        >
          {{ formatDate(normalizedDateRange.start) }} - {{ formatDate(normalizedDateRange.end) }}
        </div>
        <div v-else class="mt-1 text-base font-semibold text-slate-900">Выберите диапазон</div>
      </div>

      <v-chip size="small" variant="tonal" color="primary" class="hidden sm:inline-flex">
        Изменить
      </v-chip>
    </button>

    <DateRangePickModal v-model:range="calendarRange" v-model:is-open="datePickerModalModel" />

    <v-btn variant="text" color="secondary" @click="emit('reset')">Сбросить даты</v-btn>
  </div>
</template>

<style scoped lang="scss">
  .statistics-date-filter {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 20px;
  }

  @media (max-width: 600px) {
    .statistics-date-filter {
      flex-direction: column;
      align-items: stretch;
    }
  }
</style>
