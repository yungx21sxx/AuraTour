<script setup lang="ts">
import { mdiMagnify, mdiCityVariantOutline, mdiHomeOutline, mdiBed } from "@mdi/js";
import type { ICitySearchItem, IListingTypeSearchItem } from "~/modules/Booking/types/response.types";
import type { IMultiSearchResponse, IHotelSearchItem} from "~~/types/search.types";
import { useDebounce } from "~/modules/Search/composables/useDebounce";
import useShowListingCount from "~/composables/useShowListingCount";
import BookingSuggestion from "./BookingSuggestion.vue";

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

const props = defineProps<Props>();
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
        const response = await $fetch<IMultiSearchResponse>(`/api/search/multi?query=${encodeURIComponent(searchQuery.value)}`);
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

function onCitySelect(city: ICitySearchItem) {
    emit('citySelect', city);
}

function onListingTypeSelect(type: IListingTypeSearchItem) {
    emit('listingTypeSelect', type);
}

function onHotelSelect(hotel: IHotelSearchItem) {
    emit('hotelSelect', hotel);
}

function onInputFocus() {
    emit('input', searchQuery.value);
}
</script>

<template>
    <div class="booking-search-location">
        <div class="search-input">
            <v-text-field
                :clearable="true"
                v-model="searchQuery"
                placeholder="Введите название города"
                :prepend-inner-icon="mdiMagnify"
                variant="outlined"
                hide-details
                color="md3-primary"
                class="search-field"
                @input="onInputFocus"
                @click:clear="searchQuery = ''"
            ></v-text-field>
        </div>
        
        <div class="search-results">
            <div v-if="isLoading" class="loading">
                <v-progress-circular indeterminate color="md3-primary" size="32"></v-progress-circular>
            </div>
            
            <div v-else-if="searchQuery.length > 0 && multiSearchResults" class="mt-8">
                <div v-if="hasSearchResults" class="results-container">
                    <!-- Результаты поиска городов -->
                    <div v-if="multiSearchResults.cities.length > 0" class="search-section">
                        <h4 class="section-title">
                            <v-icon :icon="mdiCityVariantOutline" size="18" class="text-md3-primary mr-2"></v-icon>
                            Города
                        </h4>
                        <div class="results-list">
                            <div
                                v-for="city in multiSearchResults.cities"
                                :key="`city-${city.id}`"
                                @click="onCitySelect(city)"
                                class="result-item"
                            >
                                <div class="result-content">
                                    <div class="result-info">
                                        <span class="result-title">{{ city.cityName }}</span>
                                        <span class="result-subtitle">{{ city.regionName }}</span>
                                    </div>
                                    <v-chip 
                                        v-if="showListingCount"
                                        size="small" 
                                        color="md3-primary" 
                                        variant="tonal"
                                        class="result-count"
                                    >
                                        {{ city.listingsCount }}
                                    </v-chip>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Результаты поиска типов жилья -->
                    <div v-if="multiSearchResults.listingTypes.length > 0" class="search-section">
                        <h4 class="section-title">
                            <v-icon :icon="mdiHomeOutline" size="18" class="text-md3-primary mr-2"></v-icon>
                            Типы жилья
                        </h4>
                        <div class="results-list">
                            <div
                                v-for="type in multiSearchResults.listingTypes"
                                :key="`type-${type.id}`"
                                @click="onListingTypeSelect(type)"
                                class="result-item"
                            >
                                <div class="result-content">
                                    <div class="result-info">
                                        <span class="result-title">{{ type.name }}</span>
                                    </div>
                                    <v-chip 
                                        v-if="showListingCount"
                                        size="small" 
                                        color="md3-primary" 
                                        variant="tonal"
                                        class="result-count"
                                    >
                                        {{ type.listingsCount }}
                                    </v-chip>
                                </div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Результаты поиска отелей -->
                    <div v-if="multiSearchResults.hotels.length > 0" class="search-section">
                        <h4 class="section-title">
                            <v-icon :icon="mdiBed" size="18" class="text-md3-primary mr-2"></v-icon>
                            Отели
                        </h4>
                        <div class="results-list">
                            <div
                                v-for="hotel in multiSearchResults.hotels"
                                :key="`hotel-${hotel.id}`"
                                @click="onHotelSelect(hotel)"
                                class="result-item"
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
                    <v-icon :icon="mdiMagnify" size="48" class="text-md3-outline mb-2"></v-icon>
                    <p class="text-md3-onSurfaceVariant">Ничего не найдено по запросу "{{ searchQuery }}"</p>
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
    .search-field {
        :deep(.v-field__outline) {
            --v-field-border-opacity: 0.12;
        }
        
        :deep(.v-field--focused .v-field__outline) {
            --v-field-border-width: 2px;
        }
    }
    
    .loading {
        display: flex;
        justify-content: center;
        align-items: center;
        height: 120px;
    }
    
    .results-container {
        max-height: 400px;
        overflow-y: auto;
        
        &::-webkit-scrollbar {
            width: 4px;
        }
        
        &::-webkit-scrollbar-track {
            background: transparent;
        }
        
        &::-webkit-scrollbar-thumb {
            background: rgba(var(--v-theme-md3-outline), 0.3);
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
        color: rgb(var(--v-theme-md3-onSurface));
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
            background: rgba(var(--v-theme-md3-primary), 0.12);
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
        color: rgb(var(--v-theme-md3-onSurface));
        line-height: 1.4;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    
    .result-subtitle {
        font-size: 12px;
        color: rgb(var(--v-theme-md3-onSurfaceVariant));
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