<script setup lang="ts">
import {
    mdiCalendarMonthOutline,
    mdiMagnify,
    mdiAccountOutline,
    mdiMinus,
    mdiPlus,
    mdiTuneVariant,
    mdiArrowRightCircleOutline,
} from "@mdi/js";
import { useBookingData } from "~/modules/Booking/composables/useBookingData";
import { useBookingUI } from "~/modules/Booking/composables/useBookingUI";
import { useBookingQueryUtils } from "~/modules/Booking/composables/useBookingQueryUtils";
import { BookingService } from "~/modules/Booking/services/BookingService";
import useCatalog from "~/modules/Search/composables/useCatalog";
import type { IQueryBooking } from "~/modules/Booking/types/query.types";
import type { FiltersDTO } from "~/modules/Search/types/dto.types";
import useFilters from "~/modules/Search/composables/useFilters";
import BookingSearchLocationModal from "~/modules/Booking/components/BookingSearchLocationModal.vue";
import BookingSetDate from "~/modules/Booking/components/BookingSetDate.vue";
import BtnPrimary from "~/modules/Common/UI/BtnPrimary.vue";
import useMapCatalog from "~/modules/Search/composables/useMapCatalog";
import SetGuestSelector from "~/modules/Common/Booking/SetGuestSelector.vue";
import useSearch from "~/modules/Booking/composables/useSearch";
import type { ICitySearchItem, IListingTypeSearchItem } from "~/modules/Booking/types/response.types";
import type { IHotelSearchItem } from "~/types/search.types";

const { light } = defineProps({
    light: {
        type: Boolean,
        required: false,
        default: false,
    },
});

defineOptions({
    inheritAttrs: false,
});

const attrs = useAttrs();

// Booking composables
const { 
    selectedCity, 
    selectedListingType, 
    selectedHotel, 
    peopleCount, 
    bookingDates,
    setSelectedCity,
    setSelectedListingType,
    setSelectedHotel,
    setBookingDates
} = useBookingData();

const { 
    isLocationModalOpen, 
    isDateModalOpen, 
    openLocationModal, 
    openDateModal 
} = useBookingUI();

const { 
    parseBookingRouteQuery, 
    beautifyDate 
} = useBookingQueryUtils();

// Booking service
const bookingService = new BookingService();

// Search data
const { searchData } = useSearch();

// Other composables
const { getRedirectPath, debouncedRefreshListingList, createBookingDTO } =
    useCatalog();
const {
    parseQueryParams,
    filtersModalIsOpen,
    fetchBookingFilters,
    chosenFilters,
    filtersInitData,
} = useFilters();

const route = useRoute();

// Computed properties
const dates = computed(() => ({
    from: bookingDates.value.from,
    to: bookingDates.value.to
}));

const selectedLocation = computed(() => {
    if (selectedHotel.value) {
        return selectedHotel.value.name;
    }
    if (selectedListingType.value) {
        return selectedListingType.value.name;
    }
    if (selectedCity.value) {
        return selectedCity.value.cityName;
    }
    return null;
});

const citySlug = computed(() => selectedCity.value?.slug || null);

// Computed property for booking query parameters
const bookingQueryParams = computed(() => bookingService.getBookingQueryLinkParameters());

watch(citySlug, async (newCitySlug, oldCitySlug) => {
    // Prevent navigation if citySlug hasn't actually changed or is initial load
    if (!newCitySlug || newCitySlug === oldCitySlug) return;
    const filtersQueryParameters: FiltersDTO = parseQueryParams(route.query);
    await navigateTo({
        path: getRedirectPath(citySlug.value),
        query: {
            ...bookingQueryParams.value,
            ...filtersQueryParameters,
        },
    }, {external: true});
});

let debounceTimer: NodeJS.Timeout | null = null;

const debouncedBookingParamsWatch = async () => {
    if (debounceTimer) {
        clearTimeout(debounceTimer);
    }

    debounceTimer = setTimeout(async () => {
        const filtersQueryParameters: FiltersDTO = parseQueryParams(
            route.query,
        );
        await navigateTo({
            path: getRedirectPath(),
            query: {
                ...bookingQueryParams.value,
                ...filtersQueryParameters,
            },
        });
        const query = { ...route.query };
        const bookingParameters: IQueryBooking = parseBookingRouteQuery(query);
        const citySlug = (route.params.citySlug as string) || null;
        const typeSlug = (route.params.typeSlug as string) || null;
        createBookingDTO(bookingParameters, citySlug);
        await fetchBookingFilters(
            bookingParameters,
            selectedCity.value ? selectedCity.value.id : null,
        );
        const { priceFrom, priceTo } = filtersInitData.value;
        chosenFilters.value.priceRange = [priceFrom, priceTo];
        debouncedRefreshListingList();
        const { mapCatalogIsOpen, mapModalIsOpen } = useMapCatalog();
        if (mapCatalogIsOpen.value || mapModalIsOpen.value) {
            await refreshNuxtData("map-listings-list");
        }
    }, 300);
};

watch(bookingQueryParams, debouncedBookingParamsWatch, {
    deep: true,
});

// Event handlers for booking components
const handleCitySelect = (city: ICitySearchItem) => {
    setSelectedCity(city);
};

const handleListingTypeSelect = (listingType: IListingTypeSearchItem) => {
    setSelectedListingType(listingType);
};

const handleHotelSelect = async (hotel: IHotelSearchItem) => {
    setSelectedHotel(hotel);
    const bookingService = new BookingService();
    await bookingService.goToHotel(hotel);
};

const handleDateSave = (dates: { from: Date; to: Date }) => {
    setBookingDates(dates.from, dates.to);
};

const scrollBottom = () => window.scrollBy(0, 140);
</script>

<template>
    <form
        aria-label="Основной поиск жилья"
        :class="[
            'booking',
            {
                light: light,
            },
            attrs.class,
        ]"
        v-bind="$attrs"
    >
        <div class="booking__mobile">
            <div class="search__bar">
                <v-card
                    class="booking__location"
                    :ripple="{ class: 'ripple-color' }"
                    aria-label="Выберите курорт"
                    @click="openLocationModal"
                >
                    <v-icon :icon="mdiMagnify"></v-icon>
                    <span v-if="!selectedLocation">Выберите курорт</span>
                    <div v-else>
                        <span>{{ selectedLocation }}</span>
                    </div>
                </v-card>
            </div>
            <div class="search__chips">
                <div class="search__chips-wrapper">
                    <v-btn
                        aria-label="Выберите dates"
                        :variant="'outlined'"
                        size="large"
                        :prepend-icon="mdiCalendarMonthOutline"
                        @click="openDateModal"
                        v-if="dates.from && dates.to"
                    >
                        {{ beautifyDate(dates.from) }} -
                        {{ beautifyDate(dates.to) }}
                    </v-btn>
                    <v-btn
                        aria-label="Выберите dates"
                        :variant="'outlined'"
                        size="large"
                        :prepend-icon="mdiCalendarMonthOutline"
                        @click="openDateModal"
                        v-else
                    >
                        Выбрать даты
                    </v-btn>
                    <SetGuestSelector
                        variant="chip"
                        v-model:peaple-count="peopleCount"
                        :chip-light="light"
                    />
                    <v-btn
                        aria-label="filters"
                        color="primary"
                        size="large"
                        variant="flat"
                        :prepend-icon="mdiTuneVariant"
                        class="search__filter-chip"
                        @click="filtersModalIsOpen = true"
                        >Фильтры
                    </v-btn>
                </div>
                <BtnPrimary
                    :prepend-icon="mdiTuneVariant"
                    class="search__filter-btn"
                    @click="filtersModalIsOpen = true"
                >
                    Фильтры жилья
                </BtnPrimary>
            </div>
        </div>
        <div class="booking__desktop bg-md3-surface">
            <v-card
                aria-label="Выберите локацию"
                class="booking__input booking__input_first booking__location"
                @click="openLocationModal"
            >
                <v-icon :icon="mdiMagnify"></v-icon>
                <span v-if="!selectedLocation">Выберите курорт</span>
                <div v-else>
                    <span>{{ selectedLocation }}</span>
                </div>
            </v-card>
            <div :class="['booking__date']">
                <v-card
                    aria-label="Выберите dates"
                    class="booking__input"
                    :ripple="{ class: 'ripple-color' }"
                    @click="openDateModal"
                >
                    <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
                    <span v-if="!dates.from">Заезд</span>
                    <span v-else>{{ beautifyDate(dates.from) }}</span>
                </v-card>
                <v-card
                    aria-label="Выберите dates"
                    class="booking__input"
                    :ripple="{ class: 'ripple-color' }"
                    @click="openDateModal"
                >
                    <v-icon :icon="mdiCalendarMonthOutline"></v-icon>
                    <span v-if="!dates.to">Выезд</span>
                    <span v-else>{{ beautifyDate(dates.to) }}</span>
                </v-card>
            </div>
            <SetGuestSelector v-model:peaple-count="peopleCount" />
            <div class="booking__submit">
                <v-btn
                    aria-label="show listings"
                    @click="scrollBottom"
                    :prepend-icon="mdiMagnify"
                    width="100%"
                    class="booking__submit_btn btn-primary"
                    >Найти жилье
                </v-btn>
            </div>
        </div>
    </form>
    <BookingSearchLocationModal 
        v-model="isLocationModalOpen"
        :cities="searchData?.cities as ICitySearchItem[] || []"
        :listing-types="searchData?.listingTypes as IListingTypeSearchItem[] || []"
        @select-city="handleCitySelect"
        @select-listing-type="handleListingTypeSelect"
        @select-hotel="handleHotelSelect"
    />
    <BookingSetDate 
        v-model="isDateModalOpen"
        :date-from="dates.from"
        :date-to="dates.to"
        @save="handleDateSave"
    />
</template>

<style scoped lang="scss">
.search__chips-wrapper {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    margin-top: 24px;
    margin-bottom: 32px;
}

@media screen and (max-width: 950px) {
    .booking__desktop {
        display: none !important;
    }
    .booking__mobile {
        display: block !important;
    }

    .search__filter-btn {
        display: none;
    }
}

@media screen and (max-width: 450px) {
    .search__submit-btn {
        display: none !important;
    }
    .search__filter-chip {
        display: none;
    }
    .search__filter-btn {
        display: flex !important;
        width: 100%;
    }
}

.booking__mobile {
    display: none;

    .booking__input {
        height: 40px;
        padding-left: 8px;
        display: flex;
        align-items: center;
        gap: 8px;
        width: 100%;

        box-shadow: none;
    }

    .booking__location {
        padding-left: 16px;
        width: 100%;
        display: flex;
        gap: 8px;
        align-items: center;
        height: 50px;

        box-shadow: none !important;
        border: 1px solid #d9d9d9;
        border-radius: 16px;
    }

    .search__bar {
        display: flex;
        gap: 16px;
        align-items: center;
        margin-bottom: 16px;

        .booking__input {
            margin-bottom: 0 !important;
        }
    }
}

.amount {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;

    &__info {
        & > * {
            display: block;
        }
    }

    &__range {
        display: flex;
        gap: 8px;
        align-items: center;
    }
}

.booking {
    width: 100%;

    &__date {
        display: flex;
        gap: 16px;
    }
}

.booking__desktop {
    display: grid;
    grid-template-columns: 270px 1fr 0.7fr 170px;
    @apply shadow-sm text-md3-onSurface;
    border: 1px solid rgba(106, 109, 117, 0.3);
    align-items: center;
    //margin-top: 32px;
    border-radius: 16px;
    padding-right: 16px;

    .booking__input {
        background: rgba(255, 255, 255, 0) !important;
        padding-left: 16px;
        width: 100%;
        display: flex;
        gap: 8px;
        align-items: center;
        height: 65px;
        border-radius: 0;
        @apply text-md3-onSurface;
        box-shadow: none;

        &.error span {
            color: #ff7878;
        }

        &:not(&_first)::before {
            background: #d9d9d9;
            bottom: 15px;
            content: "";
            left: -1px;
            position: absolute;
            top: 15px;
            transition: opacity 0.2s ease;
            width: 2px;
        }
    }
}
</style>
