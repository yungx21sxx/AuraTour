import type {TSearchType} from "~/modules/Search/types/search.types";
import type {IQueryBooking} from "~/modules/Booking/types/query.types";
import type {FiltersDTO} from "~/modules/Search/types/dto.types";
import {useBookingData} from "~/modules/Booking/composables/useBookingData";
import {useBookingUI} from "~/modules/Booking/composables/useBookingUI";
import {useBookingQueryUtils} from "~/modules/Booking/composables/useBookingQueryUtils";
import {BookingService} from "~/modules/Booking/services/BookingService";
import useCatalog from "~/modules/Search/composables/useCatalog";
import useFilters from "~/modules/Search/composables/useFilters";
import useSearch from "~/modules/Booking/composables/useSearch";
import type {IListingTypeSearchItem} from "~/modules/Booking";

export interface ISearchPageInitState {
    isInitialized: boolean;
    initError: string | null;
    citySlug: string | null;
    typeSlug: string | null;
    bookingParameters: IQueryBooking | null;
    parsedFilterParams: FiltersDTO | null;
}

export interface ISearchPageInitMethods {
    initializeSearchPage(searchType: TSearchType): Promise<void>;

    setupSEOPages(): void;

    handleTypeSlugFilters(): void;

    setupDefaultSEO(
        searchType: TSearchType,
        cityName?: string,
    ): { title: string; description: string } | null;
}

export default function useSearchPageInit() {
    const route = useRoute();

    // State
    const isInitialized = useState<boolean>(
        "search-page-initialized",
        () => false,
    );
    const initError = useState<string | null>(
        "search-page-init-error",
        () => null,
    );

    // Route parameters
    const citySlug = computed(() => (route.params.citySlug as string) || null);
    const typeSlug = computed(() => (route.params.typeSlug as string) || null);

    // Parsed parameters
    const bookingParameters = useState<IQueryBooking | null>(
        "booking-parameters",
        () => null,
    );
    const parsedFilterParams = useState<FiltersDTO | null>(
        "parsed-filter-params",
        () => null,
    );

    // Dependencies
    const {
        selectedCity,
        selectedListingType,
        selectedHotel,
        setSelectedCity,
        setSelectedListingType,
        setBookingDates,
        setSelectedHotel
    } = useBookingData();

    const {
        searchData
    } = useSearch();

    const {isLocationModalOpen} = useBookingUI();

    const {parseBookingRouteQuery} = useBookingQueryUtils();

    const bookingService = new BookingService();

    const {
        createBookingDTO,
        setFiltersDTO,
        getSeoPage,
        seoPage,
        setListingTypeSEOPage,
        setCityListingTypeSEOPage,
        isFiltering,
        fetchCatalog,
        listingsList,
        currentPage,
    } = useCatalog();

    const {fetchBookingFilters, parseQueryParams, setFiltersFromQuery} =
        useFilters();

    // Helper function to set city by slug
    function setChosenCityBySlug(slug: string | null) {
        if (!slug) return;

        const selectedCity = searchData.value.cities.find(city => city.slug === slug);

        setSelectedCity(selectedCity ?? null);
    }

    function getChosenTypeBySlug(slug: string): IListingTypeSearchItem | null {
        return searchData.value.listingTypes.find(type => type.slug === slug);
    }


    async function initializeSearchPage(searchType: TSearchType): Promise<void> {
        try {
            isInitialized.value = false;
            initError.value = null;

            // Parse route query
            const query = {...route.query};
            bookingParameters.value = parseBookingRouteQuery(query);

            parsedFilterParams.value = parseQueryParams(query);

            if (typeSlug.value) {
                const selectedListingType = getChosenTypeBySlug(typeSlug.value);
                if (selectedListingType) {
                    setSelectedListingType(selectedListingType);
                    parsedFilterParams.value.housingTypesId = [selectedListingType.id]
                }
            }

            // Set chosen city
            setChosenCityBySlug(citySlug.value);

            // Set booking query using BookingService
            bookingService.setBookingFromQuery(query);

            setBookingDates(bookingParameters.value.checkIn, bookingParameters.value.checkOut);

            // Create booking DTO
            createBookingDTO(bookingParameters.value, citySlug.value);

            // Handle SEO pages
            await setupSEOPages();

            // Set up type-specific filters
            handleTypeSlugFilters();

            isInitialized.value = true;
        } catch (error) {
            console.error("Ошибка при инициализации страницы поиска:", error);
            initError.value =
                error instanceof Error ? error.message : "Неизвестная ошибка";
        }
    }

    async function setupSEOPages(): Promise<void> {
        if (typeSlug.value || citySlug.value) {
            await getSeoPage(citySlug.value, typeSlug.value);
        }

        if (typeSlug.value && !citySlug.value) {
            setListingTypeSEOPage(true);
        } else if (typeSlug.value && citySlug.value) {
            setCityListingTypeSEOPage(true);
        }
    }

    function handleTypeSlugFilters(): void {
        if (typeSlug.value && parsedFilterParams.value) {
            const searchedType = getChosenTypeBySlug(typeSlug.value);
            if (searchedType) {
                parsedFilterParams.value.housingTypesId = [searchedType.id];
            }
        }
    }

    function setupDefaultSEO(
        searchType: TSearchType,
        cityName?: string,
    ): { title: string; description: string } | null {
        if (seoPage.value) return null;

        if (searchType === "ALL") {
            return {
                title: "Поиск жилья в Абхазии — все объекты для отдыха у моря",
                description:
                    "Ищете жилье в Абхазии? Мы предлагаем широкий выбор квартир, домов, гостевых домов и отелей. Удобный поиск по цене, локации и удобствам. Бронируйте с гарантией лучшей цены!",
            };
        } else if (searchType === "CITY-ONLY" && cityName) {
            return {
                title: `${cityName} 2025 | Жилье посуточно у моря`,
                description: `${cityName} 2025, жилье посуточно. Квартиры посуточно, гостиницы, гостевые дома. Персональный подбор жилья, трансферы и экскурсии. Цены от 1 000₽/сутки!`,
            };
        }

        return null;
    }

    async function loadInitialData(): Promise<void> {
        if (!parsedFilterParams.value || !bookingParameters.value) {
            throw new Error("Параметры не инициализированы");
        }

        try {
            // Set filters DTO
            setFiltersDTO(parsedFilterParams.value);
            // Fetch booking filters
            await fetchBookingFilters(
                bookingParameters.value,
                selectedCity.value ? selectedCity.value.id : null,
            );

            // Fetch initial catalog data
            const initialData = await fetchCatalog();

            // Set filters from query
            setFiltersFromQuery(parsedFilterParams.value);

            // Initialize listings if data exists
            if (initialData && initialData.listings.length > 0) {
                listingsList.value.listings = initialData.listings;
                listingsList.value.count = initialData.count;
                currentPage.value = 2;
            }
        } catch (error) {
            console.error("Ошибка при загрузке начальных данных:", error);
            throw error;
        } finally {
            isFiltering.value = false;
        }
    }

    // Computed properties
    const canLoadData = computed(
        () =>
            isInitialized.value &&
            parsedFilterParams.value !== null &&
            bookingParameters.value !== null,
    );

    return {
        // State
        isInitialized: readonly(isInitialized),
        initError: readonly(initError),
        citySlug,
        typeSlug,
        bookingParameters: readonly(bookingParameters),
        parsedFilterParams: readonly(parsedFilterParams),
        canLoadData,

        // Methods
        initializeSearchPage,
        setupSEOPages,
        handleTypeSlugFilters,
        setupDefaultSEO,
        loadInitialData,
    };
}
