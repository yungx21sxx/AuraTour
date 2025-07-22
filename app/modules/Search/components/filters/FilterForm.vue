<script setup lang="ts">
import FilterCheckBoxes from "~/modules/Search/components/filters/FilterCheckBoxes.vue";
import useFilters from "~/modules/Search/composables/useFilters";
import useCatalog from "~/modules/Search/composables/useCatalog";
import { mdiChevronDown, mdiChevronUp } from "@mdi/js";
import { useAuthUser } from "~/modules/Auth/composables/useAuthUser";
import { useDebounce } from "~/modules/Search/composables/useDebounce";
import {
    LISTING_TYPE_OPTIONS,
    isRoomFilterDisabled,
} from "~/modules/Search/constants/listingTypes";

const { isFiltering } = useCatalog();
const { chosenFilters, filtersInitData, debouncedPerformNavigation } =
    useFilters();

const authUser = useAuthUser();

const isAdmin = computed(
    () => authUser.value && authUser.value.role === "ADMIN",
);

watch(
    chosenFilters,
    async () => {
        isFiltering.value = true;
        debouncedPerformNavigation();
    },
    {
        deep: true,
    },
);

const showRoomCountFilters = ref(true);

const roomFiltersDisable = computed(() =>
    isRoomFilterDisabled(chosenFilters.value.housingTypesId),
);

const listingTypes = [
    {
        id: "ALEAN",
        value: "ALEAN",
        name: "Алеан",
        count: 1,
    },
    {
        id: "MANUAL",
        value: "MANUAL",
        name: "Наши",
        count: 1,
    },
];
</script>

<template>
    <form class="filters" aria-label="Фильтры">
        <div class="filters__price filter">
            <span class="filter__title text-md3-primary"
                >Цена за ночь, руб</span
            >
            <div v-if="chosenFilters.priceRange">
                <div class="filter__range">
                    <v-text-field
                        v-model="chosenFilters.priceRange[0]"
                        hide-details
                        single-line
                        type="number"
                        density="compact"
                        aria-label="Минимальная цена"
                        :elevation="0"
                    ></v-text-field>
                    <v-text-field
                        v-model="chosenFilters.priceRange[1]"
                        hide-details
                        single-line
                        type="number"
                        density="compact"
                        aria-label="Максимальная цена"
                        :elevation="0"
                    ></v-text-field>
                </div>
                <v-range-slider
                    v-model="chosenFilters.priceRange"
                    :max="filtersInitData.priceTo"
                    :min="filtersInitData.priceFrom"
                    :step="1"
                    hide-details
                    color="primary"
                    aria-label="price range"
                    class="align-center"
                    density="compact"
                >
                </v-range-slider>
            </div>
            <div v-else>
                <div>
                    <v-skeleton-loader
                        type=""
                        height="80px"
                        block
                        width="100%"
                    />
                </div>
            </div>
        </div>
        <FilterCheckBoxes
            title="Источник"
            v-if="filtersInitData && isAdmin"
            :variants="listingTypes"
            v-model="chosenFilters.listingTypes"
        />
        <FilterCheckBoxes
            title="Типы жилья"
            v-if="filtersInitData"
            :variants="filtersInitData.housingTypes"
            v-model="chosenFilters.housingTypesId"
        />
        <FilterCheckBoxes
            title="Питание"
            v-if="filtersInitData"
            :variants="filtersInitData.foods"
            v-model="chosenFilters.foodsId"
        />
        <FilterCheckBoxes
            title="Инфраструктура"
            v-if="filtersInitData"
            :variants="filtersInitData.infrastructure"
            v-model="chosenFilters.infrastructureId"
        />
        <FilterCheckBoxes
            title="Удобства"
            v-if="filtersInitData"
            :variants="filtersInitData.amenities"
            v-model="chosenFilters.amenitiesId"
        />
        <div class="filters__title">
            <span>Количество комнат</span>
            <v-btn
                :icon="showRoomCountFilters ? mdiChevronUp : mdiChevronDown"
                @click="showRoomCountFilters = !showRoomCountFilters"
                variant="text"
                aria-label="show"
            ></v-btn>
        </div>
        <v-expand-transition>
            <div v-show="showRoomCountFilters">
                <v-radio-group
                    v-model="chosenFilters.minRoomCount"
                    aria-label="Количество комнат"
                    class="filter__radio"
                    :disabled="roomFiltersDisable"
                >
                    <v-radio :value="1">
                        <template #label> Неважно </template>
                    </v-radio>
                    <v-radio :value="2">
                        <template #label> 2 и более </template>
                    </v-radio>
                    <v-radio :value="3">
                        <template #label> 3 и более </template>
                    </v-radio>
                    <v-radio :value="4">
                        <template #label> 4 и более </template>
                    </v-radio>
                </v-radio-group>
            </div>
        </v-expand-transition>
    </form>
</template>

<style scoped lang="scss">
.filters {
    width: 100%;

    &__title {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-right: -16px;
    }
}

strong {
    font-size: 14px;
}

.filter {
    margin-bottom: 8px;
    &__radio {
        margin-left: -8px;
    }
    &__range {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 16px;
        margin-bottom: 8px;
    }
    &__title {
        margin-bottom: 16px;
        font-weight: 600;
        display: block;
    }
}
</style>
