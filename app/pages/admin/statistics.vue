<script setup lang="ts">
  import {
    mdiCalendarMonthOutline,
    mdiFileDocumentOutline,
    mdiCalendarCheck,
    mdiWhatsapp,
    mdiCurrencyRub,
    mdiCity,
  } from '@mdi/js';
  import { ref, onMounted, watch } from 'vue';
  import DateRangePickModal from '~/modules/Common/UI/DateRangePickModal.vue';
  import { VDataTableServer } from 'vuetify/components';

  definePageMeta({
    layout: 'admin',
    middleware: ['admin-only'],
  });

  // Типы для статистики городов
  interface Metrics {
    submits: number;
    bookings: number;
    whatsup: number;
    revenue: number;
  }

  interface ListingTypeMetrics {
    listingType: string;
    metrics: Metrics;
  }

  interface City {
    cityName: string;
    metrics: Metrics;
    listingTypes: ListingTypeMetrics[];
  }

  const datePickerModal = ref(false);
  const dateRange = ref<{ start: string | null; end: string | null }>({
    start: null,
    end: null,
  });

  function resetDates() {
    dateRange.value.start = null;
    dateRange.value.end = null;
  }

  async function fetchListings({ page, itemsPerPage, sortBy }) {
    const body: any = {
      sortBy: sortBy.length > 0 ? sortBy[0].key : 'revenue',
      page,
      itemsPerPage,
      sortOrder: sortBy.length > 0 ? sortBy[0].order : 'desc',
    };

    // Добавляем даты только если они заданы и валидны
    if (dateRange.value.start && dateRange.value.end) {
      const formattedStartDate = formatDate(dateRange.value.start);
      const formattedEndDate = formatDate(dateRange.value.end);

      // Проверяем, что отформатированные даты валидны
      const testStartDate = new Date(formattedStartDate);
      const testEndDate = new Date(formattedEndDate);

      if (!isNaN(testStartDate.getTime()) && !isNaN(testEndDate.getTime())) {
        body.startDate = formattedStartDate;
        body.endDate = formattedEndDate;
      }
    }

    const response = await $fetch(`/api/statistics/listings`, {
      method: 'POST',
      body,
    });
    return { items: response.data, total: response.pagination.totalItems };
  }
  const itemsPerPage = ref(5);
  const headers = ref([
    {
      title: 'id',
      align: 'start',
      sortable: true,
      key: 'id',
    },
    { title: 'Название', sortable: false, key: 'title', align: 'end' },
    { title: 'Просмотры', key: 'views', align: 'end' },
    { title: 'Whats Up', key: 'whatsup', align: 'end' },
    { title: 'Заявки', key: 'submits', align: 'end' },
    { title: 'Брони', key: 'bookings', align: 'end' },
    { title: 'Прибыль', key: 'revenue', align: 'end' },
    { title: 'В избранных', key: 'favorites', align: 'end' },
  ]);
  const search = ref('');
  const serverItems = ref([]);
  const loading = ref(true);
  const totalItems = ref(0);
  function loadItems({ page, itemsPerPage, sortBy }) {
    loading.value = true;
    fetchListings({ page, itemsPerPage, sortBy }).then(({ items, total }) => {
      serverItems.value = items;
      totalItems.value = total;
      loading.value = false;
    });
  }
  const selectedListings = ref([]);

  // Данные для статистики по городам
  const citiesData = ref<City[]>([]);
  const allStatistics = ref<Metrics>({ submits: 0, bookings: 0, whatsup: 0, revenue: 0 });
  const citiesLoading = ref(false);

  const onSelect = async (IDs: number[] | string[]) => {
    const id = IDs[0];
    const link = typeof id === 'string' ? `/hotel/${id}` : `/listing/${id}`;
    await navigateTo(link, {
      open: {
        target: '_blank',
      },
    });
  };

  // Функция для загрузки статистики по городам
  async function fetchCitiesStatistics() {
    citiesLoading.value = true;
    try {
      const body: any = {};
      if (dateRange.value.start && dateRange.value.end) {
        body.startDate = formatDate(dateRange.value.start);
        body.endDate = formatDate(dateRange.value.end);
      }

      const response = await $fetch('/api/statistics/cities', {
        method: 'POST',
        body,
      });
      citiesData.value = response.cities;
      allStatistics.value = response.allStatistics;
    } catch (error) {
      console.error('Ошибка при загрузке статистики по городам:', error);
      citiesData.value = [];
      allStatistics.value = { submits: 0, bookings: 0, whatsup: 0, revenue: 0 };
    } finally {
      citiesLoading.value = false;
    }
  }

  function formatDate(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0'); // Месяцы с 0 до 11
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  watch(
    dateRange,
    async () => {
      await loadItems({
        page: 1,
        itemsPerPage: 5,
        sortBy: [],
      });
      await fetchCitiesStatistics();
    },
    { deep: true },
  );

  // Загружаем данные при инициализации
  onMounted(async () => {
    await fetchCitiesStatistics();
  });
</script>

<template>
  <h1 class="text-center">Статистика</h1>
  <div class="date-inputs mt-8">
    <v-card class="dates" @click="datePickerModal = true">
      <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
      <span v-if="dateRange.start && dateRange.end"
        >{{ formatDate(dateRange.start) }} - {{ formatDate(dateRange.end) }}</span
      >
      <span v-else>Выберите диапазон</span>
    </v-card>
    <DateRangePickModal v-model:range="dateRange" v-model:is-open="datePickerModal" />
  </div>
  <v-btn @click="resetDates">Сбросить даты</v-btn>

  <!-- Статистика по городам -->
  <div class="mt-8">
    <v-progress-circular
      v-if="citiesLoading"
      indeterminate
      color="primary"
      class="mb-4"
    ></v-progress-circular>

    <!-- Общая статистика -->
    <div v-if="!citiesLoading" class="mb-8">
      <h3 class="mb-4 text-2xl font-bold text-center">Общая статистика</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 statistics-cards">
        <div>
          <v-card class="statistics-card statistics-card--submits" elevation="6" rounded="lg">
            <v-card-text class="text-center p-6">
              <v-icon
                size="48"
                class="mb-3"
                color="warning"
                :icon="mdiFileDocumentOutline"
              ></v-icon>
              <div class="text-3xl font-bold mb-2">{{ allStatistics.submits }}</div>
              <div class="text-lg text-md3-onSurfaceVariant">Всего заявок</div>
            </v-card-text>
          </v-card>
        </div>
        <div>
          <v-card class="statistics-card statistics-card--bookings" elevation="6" rounded="lg">
            <v-card-text class="text-center p-6">
              <v-icon size="48" class="mb-3" color="success" :icon="mdiCalendarCheck"></v-icon>
              <div class="text-3xl font-bold mb-2">{{ allStatistics.bookings }}</div>
              <div class="text-lg text-md3-onSurfaceVariant">Всего броней</div>
            </v-card-text>
          </v-card>
        </div>
        <div>
          <v-card class="statistics-card statistics-card--whatsapp" elevation="6" rounded="lg">
            <v-card-text class="text-center p-6">
              <v-icon size="48" class="mb-3" color="info" :icon="mdiWhatsapp"></v-icon>
              <div class="text-3xl font-bold mb-2">{{ allStatistics.whatsup }}</div>
              <div class="text-lg text-md3-onSurfaceVariant">Всего WhatsApp</div>
            </v-card-text>
          </v-card>
        </div>
        <div>
          <v-card class="statistics-card statistics-card--revenue" elevation="6" rounded="lg">
            <v-card-text class="text-center p-6">
              <v-icon size="48" class="mb-3" color="secondary" :icon="mdiCurrencyRub"></v-icon>
              <div class="text-3xl font-bold mb-2">{{ allStatistics.revenue.toFixed(2) }}₽</div>
              <div class="text-lg text-md3-onSurfaceVariant">Общая прибыль</div>
            </v-card-text>
          </v-card>
        </div>
      </div>
    </div>

    <div v-if="!citiesLoading && citiesData.length > 0" class="cities-statistics">
      <h3 class="mb-6 text-2xl font-bold">Статистика по городам</h3>

      <!-- Десктопная версия -->
      <v-expansion-panels variant="accordion" multiple class="cities-panels desktop-view">
        <v-expansion-panel
          v-for="city in citiesData"
          :key="city.cityName"
          elevation="2"
          class="mb-4"
        >
          <v-expansion-panel-title class="city-panel-title">
            <div class="flex items-center max-md:flex-col max-md:gap-4 justify-between w-full">
              <div class="flex items-center">
                <v-icon class="mr-3" color="primary" :icon="mdiCity"></v-icon>
                <span class="text-xl font-bold">{{ city.cityName }}</span>
              </div>
              <div class="flex gap-2 flex-wrap">
                <v-chip size="small" color="warning" variant="outlined">
                  {{ city.metrics.submits }} заявок
                </v-chip>
                <v-chip size="small" color="success" variant="outlined">
                  {{ city.metrics.bookings }} броней
                </v-chip>
                <v-chip size="small" color="secondary" variant="outlined">
                  {{ city.metrics.revenue.toFixed(0).toLocaleString() }}₽
                </v-chip>
              </div>
            </div>
          </v-expansion-panel-title>
          <v-expansion-panel-text class="p-6">
            <!-- Общие показатели города -->
            <div class="city-metrics mb-8">
              <h4 class="mb-4 text-xl font-bold">Общие показатели:</h4>
              <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                  <v-card
                    class="text-center p-4 city-metric-card bg-md3-tertiaryContainer"
                    elevation="2"
                  >
                    <v-icon
                      class="mb-3"
                      size="32"
                      color="warning"
                      :icon="mdiFileDocumentOutline"
                    ></v-icon>
                    <div class="text-2xl font-bold mb-1">{{ city.metrics.submits }}</div>
                    <div class="text-sm text-md3-onSurfaceVariant">Заявки</div>
                  </v-card>
                </div>
                <div>
                  <v-card
                    class="text-center p-4 city-metric-card bg-md3-primaryContainer"
                    elevation="2"
                  >
                    <v-icon
                      class="mb-3"
                      size="32"
                      color="success"
                      :icon="mdiCalendarCheck"
                    ></v-icon>
                    <div class="text-2xl font-bold mb-1">{{ city.metrics.bookings }}</div>
                    <div class="text-sm text-md3-onSurfaceVariant">Брони</div>
                  </v-card>
                </div>
                <div>
                  <v-card
                    class="text-center p-4 city-metric-card bg-md3-surfaceContainer"
                    elevation="2"
                  >
                    <v-icon class="mb-3" size="32" color="info" :icon="mdiWhatsapp"></v-icon>
                    <div class="text-2xl font-bold mb-1">{{ city.metrics.whatsup }}</div>
                    <div class="text-sm text-md3-onSurfaceVariant">WhatsApp</div>
                  </v-card>
                </div>
                <div>
                  <v-card
                    class="text-center p-4 city-metric-card bg-md3-secondaryContainer"
                    elevation="2"
                  >
                    <v-icon
                      class="mb-3"
                      size="32"
                      color="secondary"
                      :icon="mdiCurrencyRub"
                    ></v-icon>
                    <div class="text-2xl font-bold mb-1">
                      {{ city.metrics.revenue.toFixed(2) }}₽
                    </div>
                    <div class="text-sm text-md3-onSurfaceVariant">Прибыль</div>
                  </v-card>
                </div>
              </div>
            </div>

            <!-- Показатели по типам жилья -->
            <div v-if="city.listingTypes.length > 0">
              <h4 class="mb-4 text-xl font-bold">По типам жилья:</h4>
              <v-expansion-panels variant="popout" class="listing-types-panels">
                <v-expansion-panel
                  v-for="listingType in city.listingTypes"
                  :key="listingType.listingType"
                  elevation="1"
                  class="mb-2"
                >
                  <v-expansion-panel-title class="listing-type-title">
                    <div class="flex items-center justify-between w-full">
                      <span class="font-medium">{{ listingType.listingType }}</span>
                      <v-chip size="small" color="primary" variant="flat">
                        {{
                          listingType.metrics.submits +
                          listingType.metrics.bookings +
                          listingType.metrics.whatsup
                        }}
                        активностей
                      </v-chip>
                    </div>
                  </v-expansion-panel-title>
                  <v-expansion-panel-text class="p-4">
                    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <v-card
                          class="text-center p-3 listing-type-metric bg-md3-tertiaryContainer"
                          elevation="1"
                        >
                          <div class="text-xl font-bold mb-1">
                            {{ listingType.metrics.submits }}
                          </div>
                          <div class="text-sm">Заявки</div>
                        </v-card>
                      </div>
                      <div>
                        <v-card
                          class="text-center p-3 listing-type-metric bg-md3-primaryContainer"
                          elevation="1"
                        >
                          <div class="text-xl font-bold mb-1">
                            {{ listingType.metrics.bookings }}
                          </div>
                          <div class="text-sm">Брони</div>
                        </v-card>
                      </div>
                      <div>
                        <v-card
                          class="text-center p-3 listing-type-metric bg-md3-surfaceContainer"
                          elevation="1"
                        >
                          <div class="text-xl font-bold mb-1">
                            {{ listingType.metrics.whatsup }}
                          </div>
                          <div class="text-sm">WhatsApp</div>
                        </v-card>
                      </div>
                      <div>
                        <v-card
                          class="text-center p-3 listing-type-metric bg-md3-secondaryContainer"
                          elevation="1"
                        >
                          <div class="text-xl font-bold mb-1">
                            {{ listingType.metrics.revenue.toFixed(2) }}₽
                          </div>
                          <div class="text-sm">Прибыль</div>
                        </v-card>
                      </div>
                    </div>
                  </v-expansion-panel-text>
                </v-expansion-panel>
              </v-expansion-panels>
            </div>
          </v-expansion-panel-text>
        </v-expansion-panel>
      </v-expansion-panels>

      <!-- Мобильная версия - компактные списки -->
      <div class="mobile-view">
        <v-expansion-panels variant="accordion" multiple class="cities-panels-mobile">
          <v-expansion-panel
            v-for="city in citiesData"
            :key="city.cityName"
            elevation="1"
            class="mb-3"
          >
            <v-expansion-panel-title class="city-panel-title-mobile">
              <div class="flex items-center justify-between w-full">
                <div class="flex items-center">
                  <v-icon class="mr-2" size="20" color="primary" :icon="mdiCity"></v-icon>
                  <span class="text-lg font-bold">{{ city.cityName }}</span>
                </div>
                <v-chip size="x-small" color="primary" variant="flat">
                  {{ city.metrics.submits + city.metrics.bookings + city.metrics.whatsup }}
                </v-chip>
              </div>
            </v-expansion-panel-title>
            <v-expansion-panel-text class="p-3">
              <!-- Общие показатели города в виде списка -->
              <div class="mb-4">
                <h5 class="text-sm font-bold mb-2 text-md3-onSurfaceVariant">Общие показатели:</h5>
                <v-list density="compact" class="city-metrics-list">
                  <v-list-item class="px-0">
                    <template #prepend>
                      <v-icon size="16" color="warning" :icon="mdiFileDocumentOutline"></v-icon>
                    </template>
                    <v-list-item-title class="text-sm">Заявки</v-list-item-title>
                    <template #append>
                      <span class="text-sm font-bold">{{ city.metrics.submits }}</span>
                    </template>
                  </v-list-item>
                  <v-list-item class="px-0">
                    <template #prepend>
                      <v-icon size="16" color="success" :icon="mdiCalendarCheck"></v-icon>
                    </template>
                    <v-list-item-title class="text-sm">Брони</v-list-item-title>
                    <template #append>
                      <span class="text-sm font-bold">{{ city.metrics.bookings }}</span>
                    </template>
                  </v-list-item>
                  <v-list-item class="px-0">
                    <template #prepend>
                      <v-icon size="16" color="info" :icon="mdiWhatsapp"></v-icon>
                    </template>
                    <v-list-item-title class="text-sm">WhatsApp</v-list-item-title>
                    <template #append>
                      <span class="text-sm font-bold">{{ city.metrics.whatsup }}</span>
                    </template>
                  </v-list-item>
                  <v-list-item class="px-0">
                    <template #prepend>
                      <v-icon size="16" color="secondary" :icon="mdiCurrencyRub"></v-icon>
                    </template>
                    <v-list-item-title class="text-sm">Прибыль</v-list-item-title>
                    <template #append>
                      <span class="text-sm font-bold">{{ city.metrics.revenue.toFixed(0) }}₽</span>
                    </template>
                  </v-list-item>
                </v-list>
              </div>

              <!-- Показатели по типам жилья в виде списка -->
              <div v-if="city.listingTypes.length > 0">
                <h5 class="text-sm font-bold mb-2 text-md3-onSurfaceVariant">По типам жилья:</h5>
                <v-expansion-panels variant="popout" class="listing-types-mobile">
                  <v-expansion-panel
                    v-for="listingType in city.listingTypes"
                    :key="listingType.listingType"
                    elevation="0"
                    class="mb-1"
                  >
                    <v-expansion-panel-title class="listing-type-title-mobile">
                      <div class="flex items-center justify-between w-full">
                        <span class="text-sm font-medium">{{ listingType.listingType }}</span>
                        <v-chip size="x-small" color="secondary" variant="outlined">
                          {{
                            listingType.metrics.submits +
                            listingType.metrics.bookings +
                            listingType.metrics.whatsup
                          }}
                        </v-chip>
                      </div>
                    </v-expansion-panel-title>
                    <v-expansion-panel-text class="p-2">
                      <v-list density="compact" class="listing-type-metrics-list">
                        <v-list-item class="px-0 py-1">
                          <v-list-item-title class="text-xs">Заявки</v-list-item-title>
                          <template #append>
                            <span class="text-xs font-bold text-md3-warning">{{
                              listingType.metrics.submits
                            }}</span>
                          </template>
                        </v-list-item>
                        <v-list-item class="px-0 py-1">
                          <v-list-item-title class="text-xs">Брони</v-list-item-title>
                          <template #append>
                            <span class="text-xs font-bold text-md3-success">{{
                              listingType.metrics.bookings
                            }}</span>
                          </template>
                        </v-list-item>
                        <v-list-item class="px-0 py-1">
                          <v-list-item-title class="text-xs">WhatsApp</v-list-item-title>
                          <template #append>
                            <span class="text-xs font-bold text-md3-info">{{
                              listingType.metrics.whatsup
                            }}</span>
                          </template>
                        </v-list-item>
                        <v-list-item class="px-0 py-1">
                          <v-list-item-title class="text-xs">Прибыль</v-list-item-title>
                          <template #append>
                            <span class="text-xs font-bold text-md3-secondary"
                              >{{ listingType.metrics.revenue.toFixed(0) }}₽</span
                            >
                          </template>
                        </v-list-item>
                      </v-list>
                    </v-expansion-panel-text>
                  </v-expansion-panel>
                </v-expansion-panels>
              </div>
            </v-expansion-panel-text>
          </v-expansion-panel>
        </v-expansion-panels>
      </div>
    </div>

    <v-alert v-if="!citiesLoading && citiesData.length === 0" type="info" class="mt-4">
      Нет данных для отображения за выбранный период
    </v-alert>
  </div>

  <h2 class="mt-8 mb-4">Статистика по объектам</h2>
  <v-data-table-server
    v-model:items-per-page="itemsPerPage"
    v-model="selectedListings"
    class="mt-8"
    select-strategy="single"
    show-select
    :headers="headers"
    :items="serverItems"
    :items-length="totalItems"
    :loading="loading"
    :search="search"
    item-value="id"
    @update:model-value="onSelect"
    @update:options="loadItems"
  ></v-data-table-server>
</template>

<style scoped lang="scss">
  .date-inputs {
    display: flex;
    justify-content: space-between;
    margin-bottom: 20px;
  }

  .date-inputs input {
    width: 48%;
  }

  @media (max-width: 600px) {
    .date-inputs {
      flex-direction: column;
    }
    .date-inputs input {
      width: 100%;
      margin-bottom: 10px;
    }
  }

  .dates {
    width: 100%;
    background: rgb(var(--md3-surfaceContainer)) !important;
    border-radius: 8px;
    box-shadow: none !important;
    padding: 12px 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    color: rgb(var(--md3-onSurface));
    margin-bottom: 16px;
  }

  // Стили для общей статистики
  .statistics-cards {
    .statistics-card {
      transition: all 0.3s ease;
      border-radius: 16px !important;

      &:hover {
        transform: translateY(-4px);
        box-shadow: 0 8px 25px rgba(0, 0, 0, 0.15) !important;
      }

      &--submits {
        background: rgb(var(--md3-tertiaryContainer));
        border-left: 4px solid rgb(var(--md3-warning));
      }

      &--bookings {
        background: rgb(var(--md3-primaryContainer));
        border-left: 4px solid rgb(var(--md3-success));
      }

      &--whatsapp {
        background: rgb(var(--md3-surfaceContainer));
        border-left: 4px solid rgb(var(--md3-info));
      }

      &--revenue {
        background: rgb(var(--md3-secondaryContainer));
        border-left: 4px solid rgb(var(--md3-secondary));
      }
    }
  }

  // Стили для статистики по городам
  .cities-statistics {
    .cities-panels {
      .city-panel-title {
        background: rgb(var(--md3-surfaceContainerHigh));
        border-radius: 12px 12px 0 0;

        &:hover {
          background: rgb(var(--md3-surfaceContainerHighest));
        }
      }
    }

    .city-metrics {
      .city-metric-card {
        transition: all 0.2s ease;
        border-radius: 12px !important;

        &:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1) !important;
        }
      }
    }

    .listing-types-panels {
      .listing-type-title {
        background: rgb(var(--md3-surfaceContainerLow));

        &:hover {
          background: rgb(var(--md3-surfaceContainer));
        }
      }

      .listing-type-metric {
        transition: all 0.2s ease;
        border-radius: 8px !important;

        &:hover {
          transform: translateY(-1px);
          box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08) !important;
        }
      }
    }
  }

  // Мобильная версия
  .mobile-view {
    display: none;

    @media (max-width: 768px) {
      display: block;
    }

    .cities-panels-mobile {
      .city-panel-title-mobile {
        background: rgb(var(--md3-surfaceContainer));
        padding: 12px 16px;
      }
    }

    .city-metrics-list {
      background: rgb(var(--md3-surfaceContainerLow));
      border-radius: 8px;
      padding: 8px;
    }

    .listing-types-mobile {
      .listing-type-title-mobile {
        background: rgb(var(--md3-surfaceVariant));
        padding: 8px 12px;
      }
    }

    .listing-type-metrics-list {
      background: rgb(var(--md3-surfaceContainerLowest));
      border-radius: 6px;
      padding: 4px;
    }
  }

  // Десктопная версия
  .desktop-view {
    display: block;

    @media (max-width: 768px) {
      display: none;
    }
  }

  // Общие стили для карточек
  .v-card {
    border: 1px solid rgb(var(--md3-outline));

    &:hover {
      border-color: rgb(var(--md3-primary));
    }
  }

  // Стили для текста
  h1,
  h2,
  h3,
  h4,
  h5 {
    color: rgb(var(--md3-onSurface));
  }

  .text-gray-600 {
    color: rgb(var(--md3-onSurfaceVariant)) !important;
  }

  .text-gray-700 {
    color: rgb(var(--md3-onSurface)) !important;
  }

  // Стили для чипов
  .v-chip {
    &.v-chip--variant-outlined {
      border-color: currentColor;
    }
  }

  // Стили для списков
  .v-list {
    background: transparent;
  }

  .v-list-item {
    border-radius: 6px;
    margin-bottom: 2px;

    &:hover {
      background: rgb(var(--md3-surfaceContainerHigh));
    }
  }

  // Стили для панелей расширения
  .v-expansion-panel {
    background: rgb(var(--md3-surface));
    border: 1px solid rgb(var(--md3-outlineVariant));

    &:not(:last-child) {
      border-bottom: none;
    }

    &.v-expansion-panel--active {
      border-color: rgb(var(--md3-primary));
    }
  }

  .v-expansion-panel-title {
    color: rgb(var(--md3-onSurface));

    &:hover {
      color: rgb(var(--md3-primary));
    }
  }

  .v-expansion-panel-text {
    background: rgb(var(--md3-surfaceContainerLowest));
  }

  // Стили для таблицы данных
  .v-data-table {
    background: rgb(var(--md3-surface));
    border: 1px solid rgb(var(--md3-outlineVariant));
    border-radius: 12px;
  }

  // Стили для алертов
  .v-alert {
    background: rgb(var(--md3-surfaceContainer));
    color: rgb(var(--md3-onSurface));
    border: 1px solid rgb(var(--md3-outline));
  }

  // Стили для кнопок
  .v-btn {
    border-radius: 20px;
  }

  // Стили для прогресс-индикатора
  .v-progress-circular {
    color: rgb(var(--md3-primary));
  }
</style>
