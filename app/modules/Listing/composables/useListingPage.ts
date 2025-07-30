import { format } from "date-fns";
import type { IQueryBooking } from "~/modules/Booking/types/query.types";
import type { AleanHotelDescription } from "#shared/types/response/alean.response";
import useListing from "~/modules/Listing/composables/useListing";
import useBooking from "~/modules/Booking/composables/useBooking";
import useListingBooking from "~/modules/Listing/composables/useListingBooking";
import { useAuthUser } from "~/modules/Auth/composables/useAuthUser";
import useStatistics from "~/modules/Common/useStatistics";
import {useBookingData, useBookingQueryUtils} from "~/modules/Booking";

export interface UseListingPageOptions {
    target: "page" | "modal";
    listingId?: number;
    listingCID?: string;
    listingType?: "REGULAR" | "ALEAN";
}

export interface UseListingPageReturn {
    // State
    isLoading: Ref<boolean>;
    error: Ref<Error | null>;
    mapLoaded: Ref<boolean>;
    dates: ComputedRef<{ checkIn: Date | null; checkOut: Date | null }>;
    access: ComputedRef<{ fullAccess: boolean; isListingOwner: boolean }>;
    shouldLoadAdminPanel: ComputedRef<boolean>;

    // Methods
    initializePage: () => Promise<void>;
    cleanup: () => void;

    // Composed data
    listing: any;
    aleanListing: any;
    mainListingData: any;
    listingBookingInfo: any;
    dateModal: any;
}

export default function useListingPage(
    options: UseListingPageOptions,
): UseListingPageReturn {
    const { target, listingId, listingCID, listingType = "REGULAR" } = options;

    // Composables
    const {
        initListingData,
        aleanListing,
        mainListingData,
        updateListingPrices,
        getAleanAvailability,
        clearListingData,
        listing,
        queryForGoBack,
    } = useListing();

    const {
        dateModal,
        peopleCount: bookingPeopleCount,
    } = useListingBooking();

    const {
        parseBookingRouteQuery
    } = useBookingQueryUtils();

    const { setListingBookingInfo, listingBookingInfo, peopleCount } =
        useListingBooking();
    const authUser = useAuthUser();
    const { incrementStatistic } = useStatistics();

    // State
    const isLoading = ref(false);
    const error = ref<Error | null>(null);
    const mapLoaded = ref(false);
    const stopWatchers: (() => void)[] = [];

    // Computed
    const dates = computed(() => {
        const { checkIn, checkOut } = dateModal.value;
        return { checkIn, checkOut };
    });

    const access = computed(() => {
        const fullAccess = !!(
            authUser.value && ["ADMIN", "MANAGER"].includes(authUser.value.role)
        );
        let isListingOwner = false;

        if (listingType === "ALEAN" && mainListingData.value?.owner) {
            isListingOwner = !!(
                authUser.value && authUser.value.id === mainListingData.value.owner.id
            );
        } else if (listingType === "REGULAR" && listing.value?.owner) {
            isListingOwner = !!(
                authUser.value && authUser.value.id === listing.value.owner.id
            );
        }

        return { fullAccess, isListingOwner };
    });

    const shouldLoadAdminPanel = computed(
        () => !!(access.value.isListingOwner || access.value.fullAccess),
    );

    // Methods
    const createBookingInfo = (): IQueryBooking => ({
        checkIn: dateModal.value.checkIn || null,
        checkOut: dateModal.value.checkOut || null,
        adults: bookingPeopleCount.value.adults,
        children: bookingPeopleCount.value.children,
        childrenAges: bookingPeopleCount.value.childrenAges,
    });

    const incrementViewStatistic = async () => {
        if (access.value.isListingOwner || access.value.fullAccess) return;

        try {
            const id =
                listingType === "ALEAN" ? aleanListing.value?.id : listing.value?.id;

            if (id) {
                await incrementStatistic("views", id);
            }
        } catch (e) {
            console.log("Failed to increment statistic:", e);
        }
    };

    const fetchListingData = async (bookingInfo: IQueryBooking) => {
        try {
            if (listingType === "ALEAN" && listingCID) {
                const hotel = await $fetch<AleanHotelDescription>(
                    `/api/alean/hotel/${listingCID}`,
                );
                if (!hotel) {
                    throw new Error("Отель не найден");
                }
                return hotel;
            } else if (listingType === "REGULAR" && listingId) {
                const listingData = await $fetch(`/api/listing/${listingId}`);
                if (!listingData) {
                    throw new Error("Объект не найден");
                }
                return listingData;
            }

            throw new Error("Неверные параметры для загрузки данных");
        } catch (fetchError: any) {
            // Обрабатываем ошибки от API
            if (fetchError.statusCode === 404 || fetchError.status === 404) {
                throw new Error("Объект не найден");
            }
            
            // Если это другая ошибка сети или сервера
            if (fetchError.message) {
                throw new Error(fetchError.message);
            }
            
            // Fallback для неизвестных ошибок
            throw new Error("Ошибка при загрузке данных объекта");
        }
    };

    const setupWatchers = () => {
        if (listingType === "ALEAN") {
            // Alean-specific watcher
            const aleanWatcher = watch(
                listingBookingInfo,
                async ({ checkIn, checkOut, adults, childrenAges }) => {
                    if (!checkIn || !checkOut) return;

                    await getAleanAvailability({
                        hotelCIDs: [aleanListing.value.CID],
                        checkInDate: format(new Date(checkIn), "yyyy-MM-dd"),
                        checkOutDate: format(new Date(checkOut), "yyyy-MM-dd"),
                        adults,
                        childrenAges,
                    });

                    if (target === "page") {
                        const router = useRouter();
                        await router.replace({
                            path: `/hotel/${aleanListing.value.CID}`,
                            query: {
                                checkIn:
                                    typeof checkIn === "string"
                                        ? checkIn
                                        : format(checkIn, "yyyy-MM-dd"),
                                checkOut:
                                    typeof checkOut === "string"
                                        ? checkOut
                                        : format(checkOut, "yyyy-MM-dd"),
                                adults: adults.toString(),
                                childrenAges: childrenAges.map((age) => age?.toString() || ""),
                            },
                        });
                    } else if (target === "modal") {
                        setBookingQuery({ checkIn, checkOut, adults, childrenAges });
                    }
                },
            );

            stopWatchers.push(() => aleanWatcher());
        } else {
            // Regular listing watcher
            const regularWatcher = watch(
                [dates, peopleCount],
                async ([{ checkIn, checkOut }, peopleCount]) => {
                    if (checkIn && checkOut) {
                        updateListingPrices(checkIn, checkOut, peopleCount);

                        if (target === "page") {
                            const router = useRouter();
                            await router.replace({
                                path: `/listing/${listing.value.id}`,
                                query: {
                                    checkIn:
                                        typeof checkIn === "string"
                                            ? checkIn
                                            : format(checkIn, "yyyy-MM-dd"),
                                    checkOut:
                                        typeof checkOut === "string"
                                            ? checkOut
                                            : format(checkOut, "yyyy-MM-dd"),
                                    adults: peopleCount.adults.toString(),
                                    children: peopleCount.children.toString(),
                                    childrenAges: peopleCount.childrenAges.map(
                                        (age) => age?.toString() || "",
                                    ),
                                },
                            });
                        } else if (target === "modal") {
                            const route = useRoute();
                            if (route.fullPath === "/") {
                                setBookingQuery({ checkIn, checkOut, ...peopleCount });
                            }
                        }
                    }
                },
                { deep: true },
            );

            stopWatchers.push(() => regularWatcher());
        }
    };

    const initializePage = async (): Promise<void> => {
        if (target === "page") {
            // Server-side rendering logic
            const route = useRoute();
            const query = { ...route.query };

            if (listingType === "REGULAR") {
                queryForGoBack.value = query;
            }

            const bookingQuery: IQueryBooking = parseBookingRouteQuery(query);

            try {
                const data = await fetchListingData(bookingQuery);
                if (listingType === "ALEAN") {
                    initListingData(data as AleanHotelDescription, bookingQuery, "ALEAN");
                } else {
                    initListingData(data as any, bookingQuery);
                }

                setListingBookingInfo(bookingQuery);
                mapLoaded.value = true;

                // Increment statistics after initialization
                await incrementViewStatistic();
            } catch (err) {
                error.value = err as Error;
                throw err;
            }
        } else if (target === "modal") {
            // Client-side loading logic
            try {
                isLoading.value = true;

                const bookingInfo = createBookingInfo();

                // Small delay for better UX
                await new Promise((resolve) => setTimeout(resolve, 400));

                const data = await fetchListingData(bookingInfo);

                if (listingType === "ALEAN") {
                    initListingData(data as AleanHotelDescription, bookingInfo, "ALEAN");
                } else {
                    await initListingData(data as any, bookingInfo);
                }

                setListingBookingInfo(bookingInfo);

                // Increment statistics
                await incrementViewStatistic();
            } catch (err) {
                error.value = err as Error;
            } finally {
                isLoading.value = false;
                // Delay map loading for better performance
                await new Promise((resolve) => setTimeout(resolve, 2000));
                mapLoaded.value = true;
            }
        }

        // Setup watchers after initialization
        setupWatchers();

        // Load availability for Alean listings
        if (listingType === "ALEAN" && !error.value) {
            const { checkIn, checkOut, adults, childrenAges } =
                listingBookingInfo.value;
            if (checkIn && checkOut && aleanListing.value?.CID) {
                console.log('start ploading')
                getAleanAvailability({
                    hotelCIDs: [aleanListing.value.CID],
                    checkInDate: format(new Date(checkIn), "yyyy-MM-dd"),
                    checkOutDate: format(new Date(checkOut), "yyyy-MM-dd"),
                    adults,
                    childrenAges,
                }).then((res) => {
                    console.log('end ploading');
                });
            }
        }
    };

    const applySeoMeta = () => {
        if (target !== "page") return;

        if (listingType === "ALEAN" && aleanListing.value) {
            useSeoMeta({
                title: aleanListing.value.HotelName,
                ogTitle: aleanListing.value.HotelName,
                description: `Онлайн-бронирование ${aleanListing.value.HotelName} в Абхазии, ${aleanListing.value.city.name} в Аура Тур. Номера для комфортного отдыха, расположение на карте, стоимость, отзывы посетителей, фото номеров и правила проживания на aura-tour-abkhazia.ru`,
                ogDescription: `Онлайн-бронирование ${aleanListing.value.HotelName} в Абхазии, ${aleanListing.value.city.name} в Аура Тур. Номера для комфортного отдыха, расположение на карте, стоимость, отзывы посетителей, фото номеров и правила проживания на aura-tour-abkhazia.ru`,
                ogImage: aleanListing.value?.HotelImageList?.[0]?.Url,
            });
        } else if (listingType === "REGULAR" && listing.value) {
            // Add SEO meta for regular listings
            useSeoMeta({
                title: listing.value.title,
                ogTitle: listing.value.title,
                description:
                    listing.value.description ||
                    `${listing.value.title} - бронирование жилья в Абхазии`,
                ogDescription:
                    listing.value.description ||
                    `${listing.value.title} - бронирование жилья в Абхазии`,
                ogImage: listing.value.photos?.[0]?.urlFull,
            });
        }
    };

    const cleanup = () => {
        // Stop all watchers
        stopWatchers.forEach((stop) => {
            if (typeof stop === "function") {
                stop();
            }
        });

        // Clear listing data
        clearListingData();
    };

    // Auto-cleanup on unmount
    onBeforeUnmount(() => {
        cleanup();
    });

    return {
        // State
        isLoading,
        error,
        mapLoaded,
        dates,
        access,
        shouldLoadAdminPanel,

        // Methods
        initializePage,
        cleanup,

        // Composed data
        listing,
        aleanListing,
        mainListingData,
        listingBookingInfo,
        dateModal,
    };
}
