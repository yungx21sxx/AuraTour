<script setup lang="ts">
  import StatisticsCitiesSection from '~/modules/Admin/Statistics/components/StatisticsCitiesSection.vue';
  import StatisticsDateFilter from '~/modules/Admin/Statistics/components/StatisticsDateFilter.vue';
  import StatisticsListingsTable from '~/modules/Admin/Statistics/components/StatisticsListingsTable.vue';
  import useStatisticsPage from '~/modules/Admin/Statistics/composables/useStatisticsPage';

  const {
    allStatistics,
    citiesData,
    citiesLoading,
    datePickerModal,
    dateRange,
    formatStatisticsDate,
    headers,
    itemsPerPage,
    loadListings,
    loading,
    openListing,
    resetDates,
    serverItems,
    summaryCharts,
    totalItems,
  } = useStatisticsPage();
</script>

<template>
  <div class="statistics-page">
    <section class="statistics-page__module">
      <StatisticsDateFilter
        :date-picker-modal="datePickerModal"
        :date-range="dateRange"
        :format-date="formatStatisticsDate"
        @update:date-picker-modal="datePickerModal = $event"
        @update:date-range="dateRange = $event"
        @reset="resetDates"
      />
    </section>

    <section class="statistics-page__module">
      <div
        v-if="citiesLoading && !citiesData.length && !summaryCharts.length"
        class="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div class="mb-6">
          <USkeleton class="mb-2 h-8 w-48" />
          <USkeleton class="h-4 w-full" />
        </div>

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <USkeleton
            v-for="index in 4"
            :key="`summary-loader-${index}`"
            class="h-32 w-full rounded-2xl border border-slate-200"
          />
        </div>
      </div>

      <StatisticsCitiesSection
        v-else
        :cities="citiesData"
        :loading="citiesLoading"
        :metrics="allStatistics"
        :summary-charts="summaryCharts"
      />
    </section>

    <section class="statistics-page__module">
      <div
        v-if="loading && !serverItems.length"
        class="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div class="mb-6">
          <USkeleton class="mb-2 h-8 w-48" />
          <USkeleton class="h-4 w-full" />
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <USkeleton
            v-for="index in 3"
            :key="`table-metric-loader-${index}`"
            class="h-32 w-full rounded-2xl border border-slate-200"
          />
        </div>

        <USkeleton class="mt-6 h-64 w-full rounded-2xl border border-slate-200" />
      </div>

      <StatisticsListingsTable
        v-else
        :headers="headers"
        :items="serverItems"
        :items-per-page="itemsPerPage"
        :loading="loading"
        :total-items="totalItems"
        @update:items-per-page="itemsPerPage = $event"
        @options="loadListings"
        @open="openListing"
      />
    </section>
  </div>
</template>

<style scoped lang="scss">
  .statistics-page {
    display: flex;
    flex-direction: column;
    gap: 16px;

    @media (min-width: 640px) {
      gap: 24px;
    }

    h1,
    h2,
    h3,
    h4,
    h5 {
      color: rgb(var(--secondary-900));
    }
  }
</style>
