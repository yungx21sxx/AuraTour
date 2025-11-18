<template>
  <div>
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
    <div v-if="isLoading">Загрузка данных...</div>
    <div v-else-if="error">Ошибка загрузки данных: {{ error }}</div>
    <div v-else>
      <!--			<ApexCharts v-if="loaded" class="mt-4" type="line" :options="chartOptions" :series="series" />-->
      <v-container v-if="!emptyData">
        <v-row>
          <v-col v-for="item in series" :key="item.name" cols="12" md="4">
            <v-card color="primary">
              <v-card-title
                ><span class="text-xl">{{ item.count }}</span></v-card-title
              >
              <v-card-subtitle>{{ item.name }}</v-card-subtitle>
              <v-card-text>
                <v-sparkline
                  :model-value="item.data"
                  :labels="item.labels"
                  line-width="2"
                  stroke-linecap="round"
                  padding="8"
                  height="64"
                  auto-draw
                />
              </v-card-text>
            </v-card>
          </v-col>
        </v-row>
      </v-container>
      <v-alert v-else type="info" class="mb-4" text="Нет данных"></v-alert>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ref, watch, onMounted } from 'vue';
  import useListing from '~/modules/Listing/composables/useListing';
  import { mdiCalendarMonthOutline } from '@mdi/js';
  import DateRangePickModal from '~/modules/Common/UI/DateRangePickModal.vue';

  const loaded = ref(false);

  onMounted(() => {
    loaded.value = true;
  });

  interface StatisticItem {
    date: string;
    views: number;
    favorites: number;
    bookings: number;
    submits: number;
    revenue: number;
    whatsup: number;
  }

  interface SeriesItem {
    name: string;
    data: number[];
    count: number;
    labels: string[];
  }

  const datePickerModal = ref(false);
  const dateRange = ref<{ start: Date | null; end: Date | null }>({
    start: null,
    end: null,
  });
  const emptyData = ref(false);

  const series = ref<SeriesItem[]>([]);

  const isLoading = ref<boolean>(false);
  const error = ref<string | null>(null);

  // Функция для форматирования даты в 'yyyy-MM-dd'
  function formatDate(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0'); // Месяцы с 0 до 11
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  // Функция для получения массива дат в диапазоне
  function getDatesInRange(start: Date, end: Date): Date[] {
    const date = new Date(start.getTime());
    const dates: Date[] = [];

    while (date <= end) {
      dates.push(new Date(date));
      date.setDate(date.getDate() + 1);
    }
    return dates;
  }

  // Функция для форматирования даты для меток на графике 'dd MMM'
  function formatDateLabel(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const monthNames = [
      'Янв',
      'Фев',
      'Мар',
      'Апр',
      'Май',
      'Июн',
      'Июл',
      'Авг',
      'Сен',
      'Окт',
      'Ноя',
      'Дек',
    ];
    const month = monthNames[date.getMonth()];
    return `${day} ${month}`;
  }

  const { mainListingData } = useListing();
  const fetchData = async (): Promise<void> => {
    isLoading.value = true;
    error.value = null;

    try {
      const queryParams: any = {};

      // Форматируем даты в YYYY-MM-DD формат, если они заданы
      if (dateRange.value.start && dateRange.value.end) {
        queryParams.startDate = formatDate(dateRange.value.start);
        queryParams.endDate = formatDate(dateRange.value.end);
      }

      const response = await $fetch(`/api/statistics/${mainListingData.value.id}`, {
        query: queryParams,
      });
      processChartData(response.statistics);
    } catch (err) {
      console.error('Ошибка при получении данных:', err);
      error.value = 'Не удалось загрузить данные.';
    } finally {
      isLoading.value = false;
    }
  };

  const processChartData = (data: StatisticItem[]): void => {
    emptyData.value = !data.length;
    if (!data.length) {
      return;
    }

    // Данные уже приходят сгруппированными с сервера (максимум 10 точек)
    const views: number[] = [];
    const favorites: number[] = [];
    const bookings: number[] = [];
    const submits: number[] = [];
    const revenue: number[] = [];
    const whatsup: number[] = [];
    const labels: string[] = [];

    data.forEach((item) => {
      views.push(item.views || 0);
      favorites.push(item.favorites || 0);
      bookings.push(item.bookings || 0);
      submits.push(item.submits || 0);
      revenue.push(item.revenue || 0);
      whatsup.push(item.whatsup || 0);

      // Форматируем дату для метки
      const date = new Date(item.date);
      labels.push(formatDateLabel(date));
    });

    // Считаем общие суммы
    const totalViews = data.reduce((sum, item) => sum + (item.views || 0), 0);
    const totalFavorites = data.reduce((sum, item) => sum + (item.favorites || 0), 0);
    const totalBookings = data.reduce((sum, item) => sum + (item.bookings || 0), 0);
    const totalSubmits = data.reduce((sum, item) => sum + (item.submits || 0), 0);
    const totalRevenue = data.reduce((sum, item) => sum + (item.revenue || 0), 0);
    const totalWhatsup = data.reduce((sum, item) => sum + (item.whatsup || 0), 0);

    series.value = [
      { name: 'Просмотры', data: views, count: totalViews, labels },
      { name: 'Избранное', data: favorites, count: totalFavorites, labels },
      { name: 'Бронирования', data: bookings, count: totalBookings, labels },
      { name: 'Заявки', data: submits, count: totalSubmits, labels },
      { name: 'WhatsApp', data: whatsup, count: totalWhatsup, labels },
      { name: 'Прибыль', data: revenue, count: Math.round(totalRevenue * 100) / 100, labels },
    ];
  };

  // Инициализируем диапазон дат на последнюю неделю
  onMounted(() => {
    fetchData(); // Загружаем данные при первой загрузке
  });

  // Отслеживаем изменения диапазона дат
  watch(
    () => dateRange.value,
    () => {
      // Проверяем, что обе даты заполнены
      if (dateRange.value.start && dateRange.value.end) {
        fetchData();
      }
    },
    { deep: true },
  );
</script>

<style scoped>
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
    border-radius: 8px;
    box-shadow: none !important;
    padding: 12px 12px;
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 16px;
  }
</style>
