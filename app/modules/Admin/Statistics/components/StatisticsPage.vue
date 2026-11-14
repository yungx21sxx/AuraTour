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
          <v-skeleton-loader type="heading" class="mb-2" />
          <v-skeleton-loader type="text" />
        </div>

        <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <v-skeleton-loader
            v-for="index in 4"
            :key="`summary-loader-${index}`"
            class="rounded-3xl border border-slate-200"
            type="article"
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
          <v-skeleton-loader type="heading" class="mb-2" />
          <v-skeleton-loader type="text" />
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <v-skeleton-loader
            v-for="index in 3"
            :key="`table-metric-loader-${index}`"
            class="rounded-3xl border border-slate-200"
            type="list-item-two-line"
          />
        </div>

        <v-skeleton-loader class="mt-6 rounded-3xl border border-slate-200" type="table" />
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
      color: rgb(var(--md3-onSurface));
    }

    .v-btn {
      border-radius: 20px;
    }

    .v-progress-circular {
      color: rgb(var(--md3-primary));
    }
  }
</style>
