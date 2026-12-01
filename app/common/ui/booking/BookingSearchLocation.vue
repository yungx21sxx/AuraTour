<script setup lang="ts">
  import type {
    ICitySearchItem,
    IHotelSearchItem,
    IListingTypeSearchItem,
    IMultiSearchResponse,
  } from '#shared/types/response/search.response';
    import { apiFetch } from '~/common/api/client';
  import { useDebounce } from '~/common/lib/useDebounce';
  import useShowListingCount from '~/common/lib/useShowListingCount';
    import BookingSuggestion from './BookingSuggestion.vue';

  interface Props {
    cities: ICitySearchItem[];
    listingTypes: IListingTypeSearchItem[];
    onlySearch?: boolean;
  }

  interface Emits {
    (e: 'citySelect', city: ICitySearchItem): void;
    (e: 'listingTypeSelect', type: IListingTypeSearchItem): void;
    (e: 'hotelSelect', hotel: IHotelSearchItem): void;
    (e: 'input', value: string): void;
    (e: 'active'): void;
  }

  defineProps<Props>();
  const emit = defineEmits<Emits>();

  const searchQuery = ref<string>('');
  const isLoading = ref(false);
  const multiSearchResults = ref<IMultiSearchResponse | null>(null);
  const showListingCount = useShowListingCount();

  // Функция для выполнения поиска с debounce
  const debouncedSearch = useDebounce(async () => {
    if (!searchQuery.value?.trim()) {
      multiSearchResults.value = null;
      return;
    }

    try {
      isLoading.value = true;
      const response = await apiFetch<IMultiSearchResponse>(
        `/api/search/multi?query=${encodeURIComponent(searchQuery.value)}`,
      );
      multiSearchResults.value = response;
    } catch (error) {
      console.error('Ошибка при поиске:', error);
    } finally {
      isLoading.value = false;
    }
  }, 300);

  // Отслеживаем изменения в поисковом запросе
  watch(searchQuery, (newValue) => {
    emit('input', newValue);
    debouncedSearch();
  });

  // Вычисляемое свойство для проверки наличия результатов поиска
  const hasSearchResults = computed(() => {
    if (!multiSearchResults.value) return false;

    const { cities, listingTypes, hotels } = multiSearchResults.value;
    return cities.length > 0 || listingTypes.length > 0 || hotels.length > 0;
  });

  const clearSearchQuery = () => (searchQuery.value = '');

  function onCitySelect(city: ICitySearchItem) {
    clearSearchQuery();
    emit('citySelect', city);
  }

  function onListingTypeSelect(type: IListingTypeSearchItem) {
    clearSearchQuery();
    emit('listingTypeSelect', type);
  }

  function onHotelSelect(hotel: IHotelSearchItem) {
    clearSearchQuery();
    emit('hotelSelect', hotel);
  }

  function onInputFocus() {
    emit('input', searchQuery.value);
  }
</script>

<template>
  <div class="booking-search-location">
    <div class="search-input">
      <UInput
        v-model="searchQuery"
        size="lg"
        placeholder="Найти город, тип жилья или отель"
        class="w-full"
        :ui="{
          root: 'w-full',
          base: 'h-11 rounded-full bg-neutral-50 ps-11 text-sm ring-neutral-300 placeholder:text-secondary-400 hover:bg-white focus-visible:bg-white focus-visible:ring-primary-700',
          leading: 'ps-4',
          trailing: 'pe-1.5',
        }"
        @input="onInputFocus"
      >
        <template #leading>
          <UIcon name="i-lucide-search" class="size-[18px] text-primary-700" />
        </template>
        <template v-if="searchQuery" #trailing>
          <UButton
            color="neutral"
            variant="ghost"
            size="xs"
            square
            aria-label="Очистить"
            class="rounded-full text-secondary-500"
            @click="searchQuery = ''"
          >
            <UIcon name="i-lucide-x" class="size-4" />
          </UButton>
        </template>
      </UInput>
    </div>

    <div class="search-results">
      <div v-if="isLoading" class="loading">
        <span
          class="h-8 w-8 animate-spin rounded-full border-2 border-primary-700 border-t-transparent"
          aria-hidden="true"
        />
      </div>

      <div v-else-if="searchQuery.length > 0 && multiSearchResults" class="mt-8">
        <div v-if="hasSearchResults" class="results-container">
          <!-- Результаты поиска городов -->
          <div v-if="multiSearchResults.cities.length > 0" class="search-section">
            <h4 class="section-title">
              <UIcon name="i-lucide-building" class="size-[18px] mr-2 text-primary-700" />
              Города
            </h4>
            <div class="results-list">
              <div
                v-for="city in multiSearchResults.cities"
                :key="`city-${city.id}`"
                class="result-item"
                @click="onCitySelect(city)"
              >
                <div class="result-content">
                  <div class="result-info">
                    <span class="result-title">{{ city.cityName }}</span>
                    <span class="result-subtitle">{{ city.regionName }}</span>
                  </div>
                  <UBadge
                    v-if="showListingCount"
                    size="sm"
                    color="primary"
                    variant="soft"
                    class="result-count"
                  >
                    {{ city.listingsCount }}
                  </UBadge>
                </div>
              </div>
            </div>
          </div>

          <!-- Результаты поиска типов жилья -->
          <div v-if="multiSearchResults.listingTypes.length > 0" class="search-section">
            <h4 class="section-title">
              <UIcon name="i-lucide-house" class="size-[18px] mr-2 text-primary-700" />
              Типы жилья
            </h4>
            <div class="results-list">
              <div
                v-for="type in multiSearchResults.listingTypes"
                :key="`type-${type.id}`"
                class="result-item"
                @click="onListingTypeSelect(type)"
              >
                <div class="result-content">
                  <div class="result-info">
                    <span class="result-title">{{ type.name }}</span>
                  </div>
                  <UBadge
                    v-if="showListingCount"
                    size="sm"
                    color="primary"
                    variant="soft"
                    class="result-count"
                  >
                    {{ type.listingsCount }}
                  </UBadge>
                </div>
              </div>
            </div>
          </div>

          <!-- Результаты поиска отелей -->
          <div v-if="multiSearchResults.hotels.length > 0" class="search-section">
            <h4 class="section-title">
              <UIcon name="i-lucide-bed" class="size-[18px] mr-2 text-primary-700" />
              Отели
            </h4>
            <div class="results-list">
              <div
                v-for="hotel in multiSearchResults.hotels"
                :key="`hotel-${hotel.id}`"
                class="result-item"
                @click="onHotelSelect(hotel)"
              >
                <div class="result-content">
                  <div class="result-info">
                    <span class="result-title">{{ hotel.name }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div v-else class="no-results">
          <UIcon name="i-lucide-search" class="size-12 mb-2 text-secondary-400" />
          <p class="text-secondary-500">Ничего не найдено по запросу "{{ searchQuery }}"</p>
        </div>
      </div>

      <div v-else-if="!onlySearch" class="suggestions mt-4">
        <BookingSuggestion
          :cities="cities"
          :listing-types="listingTypes"
          @city-select="onCitySelect"
          @listing-type-select="onListingTypeSelect"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
  .booking-search-location {
    .loading {
      display: flex;
      justify-content: center;
      align-items: center;
      height: 120px;
    }

    .results-container {
      overflow: visible;

      &::-webkit-scrollbar {
        width: 4px;
      }

      &::-webkit-scrollbar-track {
        background: transparent;
      }

      &::-webkit-scrollbar-thumb {
        background: color-mix(in srgb, var(--color-secondary-400) 30%, transparent);
        border-radius: 2px;
      }
    }

    .search-section {
      margin-bottom: 20px;

      &:last-child {
        margin-bottom: 0;
      }
    }

    .section-title {
      display: flex;
      align-items: center;
      font-size: 14px;
      font-weight: 600;
      color: var(--color-secondary-900);
      margin-bottom: 8px;
      letter-spacing: 0.1px;
    }

    .results-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .result-item {
      padding: 12px 16px;
      border-radius: 12px;
      cursor: pointer;
      transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
      background: transparent;

      &:active {
        background: color-mix(in srgb, var(--color-primary-700) 12%, transparent);
        transform: translateY(0);
      }
    }

    .result-content {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
    }

    .result-info {
      display: flex;
      flex-direction: column;
      gap: 2px;
      flex: 1;
      min-width: 0;
    }

    .result-title {
      font-size: 14px;
      font-weight: 500;
      color: var(--color-secondary-900);
      line-height: 1.4;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .result-subtitle {
      font-size: 12px;
      color: var(--color-secondary-500);
      line-height: 1.3;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .result-count {
      flex-shrink: 0;
      margin-left: 12px;
      font-size: 11px;
      font-weight: 600;
      height: 24px;
      min-width: 32px;
    }

    .no-results {
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      height: 160px;
      text-align: center;

      p {
        font-size: 14px;
        margin: 0;
        max-width: 280px;
      }
    }
  }
</style>
