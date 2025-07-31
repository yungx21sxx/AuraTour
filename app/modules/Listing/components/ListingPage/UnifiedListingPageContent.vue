<script setup lang="ts">
import MenuMain from "~/modules/Menu/components/MenuMain.vue";
import AncorsMenuFixed from "~/modules/Listing/components/ListingPage/Menu/AncorsMenuFixed.vue";
import ListingHeader from "~/modules/Listing/components/ListingPage/ListingHeader.vue";
import GalleryMainSlider from "~/modules/Listing/components/Gallery/GalleryMainSlider.vue";
import GalleryFullScreenModal from "~/modules/Listing/components/Gallery/GalleryFullScreenModal.vue";
import ListingDescription from "~/modules/Listing/components/ListingPage/ListingDescription.vue";
import ListingRules from "~/modules/Listing/components/ListingPage/ListingRules.vue";
import ListingRooms from "~/modules/Listing/components/ListingPage/ListingRooms.vue";
import ListingYMap from "~/modules/Listing/components/ListingPage/ListingYMap.vue";
import ListingBookingForm from "~/modules/Listing/components/ListingBooking/ListingBookingForm.vue";
import SimilarListings from "~/modules/Listing/components/ListingPage/SimilarListings.vue";
import ListingBookingConfirmModal from "~/modules/Listing/components/ListingBooking/ListingBookingConfirmModal.vue";
import GalleryDesktopPreviews from "~/modules/Listing/components/Gallery/GalleryDesktopPreviews.vue";
import GalleryThumbsModal from "~/modules/Listing/components/Gallery/GalleryThumbsModal.vue";
import ListingReviews from "~/modules/Listing/components/ListingPage/ListingReviews.vue";
import UpdateScoreForm from "~/modules/Admin/Listing/components/UpdateScoreForm.vue";
import AleanRooms from "~/modules/Listing/components/Alean/AleanRooms.vue";
import AleanListingDescription from "~/modules/Listing/components/Alean/AleanListingDescription.vue";
import useListingPageInit from "~/modules/Listing/composables/useListingPageInit";
import useListingBooking from "~/modules/Listing/composables/useListingBooking";
import useListing from "~/modules/Listing/composables/useListing";
import { format } from "date-fns";

interface Props {
    target: "page" | "modal";
    listingId?: number;
    listingCID?: string;
}

const props = defineProps<Props>();

// Определяем тип листинга на основе переданных props
const listingType = computed(() => props.listingCID ? "ALEAN" : "REGULAR");

// Use the shared initialization composable
const composableResult = useListingPageInit({
    target: props.target,
    ...(props.listingId && { listingId: props.listingId }),
    ...(props.listingCID && { listingCID: props.listingCID }),
    listingType: listingType.value,
});

const {
    isLoading,
    error,
    mapLoaded,
    dates,
    access,
    shouldLoadAdminPanel,
    initializePage,
    listing,
    aleanListing,
    listingBookingInfo,
    dateModal,
    currentPhoto,
    galleyThumbsModalIsOpen,
    isMobileOrTablet,
    ListingAdminPanel,
    handlePageInit,
    VideoUploader,
    ListingVideoPlayer,
} = composableResult;

// Для Alean листингов нужна дополнительная логика
if (listingType.value === "ALEAN") {
    const { listingBookingInfo: aleanBookingInfo } = useListingBooking();
    const { getAleanAvailability } = useListing();

    onMounted(async () => {
        const {
            checkIn,
            checkOut,
            adults,
            childrenAges
        } = aleanBookingInfo.value;

        if (checkIn && checkOut && aleanListing?.value?.CID) {
            await getAleanAvailability({
                hotelCIDs: [aleanListing.value.CID],
                checkInDate: format(new Date(checkIn), "yyyy-MM-dd"),
                checkOutDate: format(new Date(checkOut), "yyyy-MM-dd"),
                adults,
                childrenAges,
            });
        }
    });
}

// Получаем текущий листинг в зависимости от типа
const currentListing = computed(() => {
    return listingType.value === "ALEAN" ? aleanListing?.value : listing?.value;
});

try {
    await handlePageInit();
} catch (err: unknown) {
    console.error('Error during page initialization:', err);

    const error = err as any;
    
    // Handle 404 errors
    if (error.statusCode === 404 || error.status === 404 || error.message?.includes('Object not found')) {
        throw createError({
            statusCode: 404,
            statusMessage: listingType.value === "ALEAN" ? 'Отель не найден' : 'Объект не найден'
        });
    }

    console.log(err);

    // Handle other errors
    throw createError({
        statusCode: 500,
        statusMessage: 'Ошибка сервера',
        message: error.message
    });
}

// SEO мета в зависимости от типа листинга
if (props.target === 'page' && currentListing.value) {
    if (listingType.value === "ALEAN" && aleanListing?.value) {
        useSeoMeta({
            title: aleanListing.value.HotelName,
            ogTitle: aleanListing.value.HotelName,
            description: `Онлайн-бронирование ${aleanListing.value.HotelName} в Абхазии, ${aleanListing.value.city.name} в Аура Тур. Номера для комфортного отдыха, расположение на карте, стоимость, отзывы посетителей, фото номеров и правила проживания на aura-tour-abkhazia.ru`,
            ogDescription: `Онлайн-бронирование ${aleanListing.value.HotelName} в Абхазии, ${aleanListing.value.city.name} в Аура Тур. Номера для комфортного отдыха, расположение на карте, стоимость, отзывы посетителей, фото номеров и правила проживания на aura-tour-abkhazia.ru`,
            ogImage: aleanListing.value?.HotelImageList?.[0]?.Url,
        });
    } else if (listingType.value === "REGULAR" && listing?.value) {
        useSeoMeta({
            title: listing.value.title,
            ogTitle: listing.value.title,
            description: listing.value.description || `${listing.value.title} - бронирование жилья в Абхазии`,
            ogDescription: listing.value.description || `${listing.value.title} - бронирование жилья в Абхазии`,
            ogImage: listing.value.photos?.[0]?.urlFull,
        });
    }
}
</script>

<template>
    <div>
        <!-- Loading State -->
        <div v-if="isLoading" class="loading-container">
            <div class="loading-content">
                <v-progress-circular color="primary" indeterminate size="64" />
                <p class="mt-4 text-center">
                    {{ listingType === "ALEAN" ? "Загружаем информацию об отеле..." : "Загружаем информацию об объекте..." }}
                </p>
            </div>
        </div>

        <!-- Error State -->
        <div v-else-if="error" class="error-container">
            <v-alert
                type="error"
                :title="'Ошибка загрузки'"
                :text="error.message"
                class="mb-4"
            />
        </div>

        <!-- Main Content -->
        <template v-else-if="currentListing">
            <!-- Menu for page mode -->
            <MenuMain v-if="target === 'page'" class="mt-4" />

            <div class="wrapper">
                <!-- Admin Panel -->
                <Suspense>
                    <ListingAdminPanel
                        v-if="shouldLoadAdminPanel"
                    />
                </Suspense>

                <!-- Listing Header -->
                <ListingHeader :target="target" />
                
                <section class="gallery-section">
                    <!-- Desktop Gallery -->
                    <div v-if="!isMobileOrTablet" class="gallery-desktop">
                        <GalleryDesktopPreviews/>
                    </div>

                    <!-- Mobile Gallery -->
                    <div v-else class="gallery-mobile">
                        <GalleryMainSlider/>
                    </div>

                    <!-- Gallery Modals -->
                    <GalleryFullScreenModal />
                    <GalleryThumbsModal v-if="galleyThumbsModalIsOpen" />
                </section>

                <!-- Update Score Form -->
                <UpdateScoreForm
                    v-if="access.fullAccess"
                    :listing-id="listingType === 'REGULAR' ? listing?.id : undefined"
                    class="mb-4"
                />
            </div>

            <!-- Main Content Grid -->
            <div class="content-grid wrapper">
                <!-- Left Column -->
                <div class="content-main">
                    <!-- Video Player (только для обычных листингов) -->
                    <section
                        v-if="listingType === 'REGULAR'"
                        class="section video-section"
                    >
                      <client-only>
                        <Suspense>
                          <ListingVideoPlayer v-if="listing.videos && listing.videos.length > 0" />
                        </Suspense>
                      </client-only>
                    </section>

                    <section
                        v-if="listingType === 'REGULAR'"
                        class="section"
                    >
                        <client-only>
                            <Suspense>
                                <VideoUploader v-if="access.fullAccess || access.isListingOwner" />
                            </Suspense>
                        </client-only>
                    </section>

                    <!-- Rooms -->
                    <section id="rooms" class="section">
                        <AleanRooms v-if="listingType === 'ALEAN'" />
                        <ListingRooms v-else />
                    </section>

                    <!-- Description -->
                    <section id="description" class="section">
                        <AleanListingDescription v-if="listingType === 'ALEAN'" />
                        <ListingDescription v-else />
                    </section>

                    <!-- Rules -->
                    <section id="rules" class="section">
                        <ListingRules />
                    </section>

                    <!-- Map -->
                    <section id="map" class="section">
                        <ListingYMap v-if="mapLoaded" />
                        <div v-else class="map-placeholder">
                            <v-progress-circular
                                color="primary"
                                indeterminate
                            />
                            <p class="mt-2">Загружаем карту...</p>
                        </div>
                    </section>
                </div>

                <!-- Right Column - Booking Form -->
                <div class="content-sidebar">
                    <div class="booking-form-sticky">
                        <ListingBookingForm target="sidebar" />
                    </div>
                </div>
            </div>
            
            <section v-if="target === 'page'" class="wrapper">
                <SimilarListings class="mt-12" />
            </section>
            
            <!-- Fixed Menu for page mode -->
            <AncorsMenuFixed v-if="target === 'page'" />

            <!-- Booking Confirmation Modal -->
            <ListingBookingConfirmModal />
        </template>
    </div>
</template>

<style scoped lang="scss">
.loading-container {
    min-height: 60vh;
    display: flex;
    align-items: center;
    justify-content: center;

    .loading-content {
        text-align: center;
        padding: 2rem;
    }
}

.error-container {
    min-height: 60vh;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-direction: column;
    padding: 2rem;
}

.gallery-section {
    margin-bottom: 2rem;
}

.content-grid {
    display: grid;
    grid-template-columns: 1fr 340px;
    gap: 24px;
    margin-top: 2rem;

    @media (max-width: 950px) {
        grid-template-columns: 1fr;
        gap: 1rem;
    }
}

.content-main {
    min-width: 0; // Prevents grid blowout
}

.content-sidebar {
    @media (max-width: 950px) {
        order: -1; // Show booking form first on mobile
    }
}

.booking-form-sticky {
    position: sticky;
    top: 4rem;

    @media (max-width: 950px) {
        position: static;
    }
}

.section {
    margin-bottom: 3rem;

    &:last-child {
        margin-bottom: 0;
    }

    @media (max-width: 768px) {
        margin-bottom: 2rem;
    }
}

.section-header {
    margin-bottom: 1.5rem;
}

.section-title {
    font-size: 1.5rem;
    font-weight: 600;
    color: rgb(var(--v-theme-primary));
    margin: 0;

    @media (max-width: 768px) {
        font-size: 1.25rem;
    }
}

.video-section {
    margin-bottom: 2rem;
}

.map-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 300px;
    background: rgb(var(--v-theme-surface));
    border-radius: 12px;
    border: 1px solid rgba(var(--v-border-color), var(--v-border-opacity));
}

// Animation for content appearance
.content-grid {
    animation: fadeIn 0.3s ease-in-out;
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(10px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}
</style>