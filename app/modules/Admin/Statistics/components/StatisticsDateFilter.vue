<script setup lang="ts">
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
      class="flex w-full items-center gap-4 rounded-3xl border border-slate-200 bg-surface px-4 py-4 text-left shadow-sm transition-all duration-200 hover:border-slate-300 hover:shadow-md"
      @click="datePickerModalModel = true"
    >
      <UIcon name="i-lucide-calendar" class="size-[22px]" />
      <div class="min-w-0 flex-1">
        <div
          class="text-[11px] font-semibold uppercase tracking-normal text-slate-500 sm:text-xs sm:tracking-[0.18em]"
        >
          Период статистики
        </div>
        <div
          v-if="normalizedDateRange.start && normalizedDateRange.end"
          class="mt-1 truncate text-sm font-semibold text-slate-900 sm:text-base"
        >
          {{ formatDate(normalizedDateRange.start) }} - {{ formatDate(normalizedDateRange.end) }}
        </div>
        <div v-else class="mt-1 text-sm font-semibold text-slate-900 sm:text-base">
          Выберите диапазон
        </div>
      </div>

      <UBadge size="sm" variant="soft" color="primary" class="hidden sm:inline-flex">
        Изменить
      </UBadge>
    </button>

    <DateRangePickModal v-model:range="calendarRange" v-model:is-open="datePickerModalModel" />

    <UButton variant="outline" color="secondary" @click="emit('reset')">Сбросить даты</UButton>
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
