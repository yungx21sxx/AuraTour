<script setup lang="ts">
import { mdiMagnify, mdiArrowRightCircleOutline, mdiChevronLeft } from "@mdi/js";
import type { ICitySearchItem, IListingTypeSearchItem } from "~/modules/Booking/types/response.types";
import useShowListingCount from "~/composables/useShowListingCount";

interface Props {
    cities: ICitySearchItem[];
    listingTypes: IListingTypeSearchItem[];
}

interface Emits {
    (e: 'citySelect', city: ICitySearchItem): void;
    (e: 'listingTypeSelect', type: IListingTypeSearchItem): void;
}

const props = defineProps<Props>();
const emit = defineEmits<Emits>();

const showListingCount = useShowListingCount();
const slide = ref(1);

function onCitySelect(city: ICitySearchItem) {
    emit('citySelect', city);
}

function onListingTypeSelect(type: IListingTypeSearchItem) {
    emit('listingTypeSelect', type);
}
</script>

<template>
    <v-window v-model="slide">
        <v-window-item :value="1">
            <h4 class="mt-4">Популярные направления</h4>
            <v-card
                v-for="city in cities.slice(0, 6)"
                :key="city.id"
                elevation="0"
                @click="onCitySelect(city)"
                class="suggestion-card"
            >
                <div class="search-res">
                    <v-icon :icon="mdiMagnify" color="onSurfaceVariant"></v-icon>
                    <p>
                        {{ city.cityName }}, <span>{{ city.regionName }}</span>
                    </p>
                    <p class="ml-auto" v-if="showListingCount">{{ city.listingsCount }}</p>
                </div>
            </v-card>
            <v-chip 
                class="mt-2 mb-2" 
                color="primary"
                :append-icon="mdiArrowRightCircleOutline" 
                @click="slide = 2"
            >
                Все направления
            </v-chip>
            
            <h4 class="mt-4">Типы жилья</h4>
            <div style="display: flex; flex-wrap: wrap; gap: 12px;">
                <v-chip
                    v-for="type in listingTypes"
                    :key="type.id"
                    elevation="0"
                    variant="outlined"
                    color="primary"
                    @click="onListingTypeSelect(type)"
                    class="listing-type-chip"
                >
                    {{ type.name }}
                </v-chip>
            </div>
        </v-window-item>
        
        <v-window-item :value="2">
            <v-chip 
                class="mt-2 mb-2" 
                color="primary"
                :prepend-icon="mdiChevronLeft" 
                @click="slide = 1"
            >
                Популярные направления
            </v-chip>
            <v-card
                v-for="city in cities"
                :key="city.id"
                elevation="0"
                @click="onCitySelect(city)"
                class="suggestion-card"
            >
                <div class="search-res">
                    <v-icon :icon="mdiMagnify" color="#6a6d81"></v-icon>
                    <p>
                        {{ city.cityName }}, <span>{{ city.regionName }}</span>
                    </p>
                    <p class="ml-auto" v-if="showListingCount">{{ city.listingsCount }}</p>
                </div>
            </v-card>
        </v-window-item>
    </v-window>
</template>

<style scoped lang="scss">
h4 {
    margin-bottom: 16px;
    @apply text-md3-onSurfaceVariant;
}

.suggestion-card {
    transition: all 0.2s ease;
    border-radius: 8px;
    cursor: pointer;

    &:hover {
        background-color: rgba(112, 89, 255, 0.05);
    }
}

.listing-type-chip {
    cursor: pointer;
    
    &:hover {
        background-color: rgba(112, 89, 255, 0.05);
    }
}

.search-res {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 12px;
    margin: 4px 0;
    border-radius: 8px;

    p {
        font-weight: 500;
        font-size: 14px;
    }

    span {
        @apply text-md3-onSurfaceVariant;
        font-weight: normal;
    }
}
</style>