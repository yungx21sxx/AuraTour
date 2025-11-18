<template>
  <v-container>
    <h1 class="mb-4">Бронирования</h1>
    <!-- Фильтры -->
    <v-row class="mb-8">
      <v-col cols="12" md="3">
        <v-autocomplete
          v-model="selectedCity"
          :items="cities"
          item-title="cityName"
          item-value="id"
          label="Выберите город"
          return-object
          hide-details
          clearable
        ></v-autocomplete>
      </v-col>

      <v-col cols="12" md="3">
        <v-select
          v-model="selectedManager"
          :items="managers"
          item-title="fullName"
          item-value="id"
          label="Выберите менеджера"
          return-object
          hide-details
          clearable
        ></v-select>
      </v-col>

      <v-col cols="12" md="3">
        <v-select
          v-model="selectedStatus"
          :items="statusOptions"
          item-title="label"
          item-value="value"
          label="Выберите статус"
          hide-details
          clearable
        ></v-select>
      </v-col>

      <v-col cols="12" md="3">
        <v-select
          v-model="selectedSortBy"
          :items="sortOptions"
          item-title="label"
          item-value="value"
          hide-details
          label="Сортировать по"
          clearable
        ></v-select>
      </v-col>
    </v-row>

    <!-- Список бронирований -->
    <div class="booking-list mb-8 mt-8">
      <v-expansion-panels>
        <FullBookingItemAdmin
          v-for="booking of bookings"
          :key="booking.id"
          :booking="booking"
          @on-update="onBookingsUpdate"
        />
      </v-expansion-panels>

      <!-- Индикатор загрузки -->
      <div v-if="isLoading" class="loading-indicator">
        <v-progress-circular indeterminate color="primary"></v-progress-circular>
      </div>

      <!-- Элемент-пустышка для Intersection Observer -->
      <div ref="observerElement"></div>
    </div>
  </v-container>
</template>

<script lang="ts" setup>
  import { ref, watch, computed, onMounted, onBeforeUnmount, nextTick } from 'vue';
  import { useFetch } from '#app';
  import useSearch from '~/modules/Booking/composables/useSearch';
  import { mdiCalendarMonthOutline, mdiPencil } from '@mdi/js';
  import BtnPrimary from '~/modules/Common/UI/BtnPrimary.vue';
  import BtnSecondary from '~/modules/Common/UI/BtnSecondary.vue';
  import FullBookingItemAdmin from '~/modules/Admin/Booking/components/FullBookingItemAdmin.vue';
  import { useAuthUser } from '~/modules/Auth/composables/useAuthUser';

  definePageMeta({
    layout: 'admin',
    middleware: ['admin-only'],
  });

  interface City {
    cityName: string;
    id: number;
  }

  interface Manager {
    fullName: string;
    id: number;
  }

  type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';

  interface StatusOption {
    value: BookingStatus;
    label: string;
  }

  interface SortOption {
    value: string;
    label: string;
  }

  // Состояние фильтров
  const selectedCity = ref<City | null>(null);
  const selectedManager = ref<Manager | null>(null);
  const selectedStatus = ref<BookingStatus | null>(null);
  const selectedSortBy = ref<string>('createdAt'); // По умолчанию сортировка по дате создания

  // Пагинация
  const currentPage = ref(1);
  const pageSize = ref(10);
  const totalPages = ref(1);

  // Списки для select
  const cities = ref<City[]>([]);
  const managers = ref<Manager[]>([]);
  const statusOptions: StatusOption[] = [
    { value: 'PENDING', label: 'Ожидает подтверждения' },
    { value: 'CONFIRMED', label: 'Подтверждено' },
    { value: 'CANCELLED', label: 'Отменено' },
    { value: 'COMPLETED', label: 'Завершено' },
  ];

  const sortOptions: SortOption[] = [
    { value: 'createdAt', label: 'Дате создания' },
    { value: 'checkIn', label: 'Дате заселения' },
  ];

  // Функции-заглушки для загрузки городов и менеджеров
  async function loadCities() {
    const { loadSearchData, searchData } = useSearch();
    await loadSearchData();
    cities.value = searchData.value.cities.map((city) => ({
      id: city.id,
      cityName: city.cityName,
    }));
  }

  async function loadManagers() {
    managers.value = await $fetch('/api/users/load-managers');
  }

  // Создаём свойство fullName для отображения в v-select

  // Список бронирований
  const bookings = ref<any[]>([]);
  const isLoading = ref(false);
  const isAllDataLoaded = ref(false);

  // Элемент для Intersection Observer
  const observerElement = ref<HTMLElement | null>(null);
  let observer: IntersectionObserver | null = null;

  const authUser = useAuthUser();
  // Загрузка данных при монтировании компонента
  onMounted(async () => {
    await loadCities();
    await loadManagers();
    if (authUser.value && authUser.value.role === 'MANAGER' && managers.value) {
      selectedManager.value =
        managers.value.find((manager) => manager.id === authUser.value?.id) || null;
    }
    resetData();
    await fetchBookings();
    initIntersectionObserver();
  });

  const onBookingsUpdate = async () => {
    resetData();
    await fetchBookings();
    // Переинициализируем observer после обновления данных
    await nextTick();
    initIntersectionObserver();
  };

  onBeforeUnmount(() => {
    if (observer) {
      observer.disconnect();
    }
  });

  // Следим за изменениями фильтров и сбрасываем состояние
  watch([selectedCity, selectedManager, selectedStatus, selectedSortBy], async () => {
    resetData();
    await fetchBookings();
    // Переинициализируем observer после загрузки новых данных
    await nextTick();
    initIntersectionObserver();
  });

  // Функция для сброса данных
  function resetData() {
    // Отключаем observer перед сбросом данных
    if (observer) {
      observer.disconnect();
      observer = null;
    }

    bookings.value = [];
    currentPage.value = 1;
    totalPages.value = 1;
    isAllDataLoaded.value = false;
    isLoading.value = false;
  }

  // Функция для получения списка бронирований
  async function fetchBookings() {
    if (isLoading.value || isAllDataLoaded.value) {
      return;
    }

    isLoading.value = true;

    try {
      const queryParams: Record<string, any> = {
        page: currentPage.value,
        pageSize: pageSize.value,
        sortBy: selectedSortBy.value,
      };

      if (selectedCity.value) {
        queryParams.cityId = selectedCity.value.id;
      }

      if (selectedManager.value) {
        queryParams.managerId = selectedManager.value.id;
      }

      if (selectedStatus.value) {
        queryParams.status = selectedStatus.value;
      }

      const response = await $fetch('/api/bookings/all', {
        params: queryParams,
      });

      // Проверяем, есть ли ошибка в ответе
      if (response && 'error' in response) {
        console.error('Ошибка от сервера:', response.error);
        return;
      }

      // Проверяем, что есть массив bookings
      if (!response || !('bookings' in response) || !Array.isArray(response.bookings)) {
        console.error('Некорректная структура данных от сервера:', response);
        return;
      }

      // Обработка полученных данных
      if (response.bookings.length > 0) {
        bookings.value.push(...response.bookings);
        totalPages.value = Math.ceil((response.totalCount || 0) / pageSize.value);

        // Увеличиваем страницу только после успешной загрузки
        currentPage.value += 1;

        // Проверяем, есть ли еще данные для загрузки
        if (currentPage.value > totalPages.value) {
          isAllDataLoaded.value = true;
        }
      } else {
        // Если данных нет, значит достигнут конец
        isAllDataLoaded.value = true;
      }
    } catch (error) {
      console.error('Ошибка при загрузке бронирований:', error);
    } finally {
      isLoading.value = false;
    }
  }

  // Инициализация Intersection Observer
  function initIntersectionObserver() {
    // Отключаем предыдущий observer
    if (observer) {
      observer.disconnect();
      observer = null;
    }

    // Проверяем, что элемент существует
    if (!observerElement.value) {
      console.warn('Observer element not found, retrying...');
      // Попробуем еще раз через небольшую задержку
      setTimeout(() => {
        if (observerElement.value) {
          initIntersectionObserver();
        }
      }, 100);
      return;
    }

    observer = new IntersectionObserver(
      (entries) => {
        if (
          entries.length > 0 &&
          entries[0].isIntersecting &&
          !isLoading.value &&
          !isAllDataLoaded.value
        ) {
          console.log('Intersection detected, loading more bookings...');
          fetchBookings();
        }
      },
      {
        root: null, // Весь viewport
        rootMargin: '0px',
        threshold: 1.0,
      },
    );

    observer.observe(observerElement.value);
    console.log('Intersection Observer initialized');
  }

  // Функция для форматирования даты
  function formatDate(dateString: string) {
    const options: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    };
    return new Date(dateString).toLocaleDateString('ru-RU', options);
  }
</script>

<style scoped>
  /* Адаптивный дизайн */
  @media (max-width: 600px) {
    .v-col {
      max-width: 100%;
      flex-basis: 100%;
    }
  }

  /* Стили для списка бронирований */

  .booking-item {
    padding: 16px;
    border-bottom: 1px solid #e0e0e0;
  }

  @media screen and (max-width: 500px) {
    .booking-list {
      margin: 32px -32px;
    }
  }

  .loading-indicator {
    display: flex;
    justify-content: center;
    padding: 16px;
  }
</style>
