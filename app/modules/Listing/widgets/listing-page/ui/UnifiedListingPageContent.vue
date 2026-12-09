<script setup lang="ts">
import { catalogScrollY, listingFromCatalog } from '~/common/navigation/listingFromCatalog'
import AleanListingDescription from '~/modules/Listing/widgets/alean-listing/ui/AleanListingDescription.vue'
import AleanRooms from '~/modules/Listing/widgets/alean-listing/ui/AleanRooms.vue'
import GalleryDesktopPreviews from '~/modules/Listing/widgets/gallery/ui/GalleryDesktopPreviews.vue'
import GalleryFullScreenModal from '~/modules/Listing/widgets/gallery/ui/GalleryFullScreenModal.vue'
import GalleryMainSlider from '~/modules/Listing/widgets/gallery/ui/GalleryMainSlider.vue'
import GalleryThumbsModal from '~/modules/Listing/widgets/gallery/ui/GalleryThumbsModal.vue'
import ListingBookingForm from '~/modules/Listing/widgets/listing-booking/ui/ListingBookingForm.vue'
import useListingPage from '~/modules/Listing/widgets/listing-page/model/useListingPage'
import ListingDescription from '~/modules/Listing/widgets/listing-page/ui/ListingDescription.vue'
import ListingHeader from '~/modules/Listing/widgets/listing-page/ui/ListingHeader.vue'
import ListingReviews from '~/modules/Listing/widgets/listing-page/ui/ListingReviews.vue'
import ListingRooms from '~/modules/Listing/widgets/listing-page/ui/ListingRooms.vue'
import ListingRules from '~/modules/Listing/widgets/listing-page/ui/ListingRules.vue'
import ListingYMap from '~/modules/Listing/widgets/listing-page/ui/ListingYMap.vue'
import AncorsMenuFixed from '~/modules/Listing/widgets/listing-page/ui/Menu/AncorsMenuFixed.vue'
import SimilarListings from '~/modules/Listing/widgets/listing-page/ui/SimilarListings.vue'

const props = defineProps<Props>()

// Define async components based on listing type
const ListingAdminPanel = defineAsyncComponent(
  () => import('~/modules/Listing/widgets/listing-admin/ui/ListingAdminPanel.vue')
)

const VideoUploader = defineAsyncComponent(
  () => import('~/modules/Listing/widgets/listing-admin/ui/VideoUploader.vue')
)

const ListingVideoPlayer = defineAsyncComponent(
  () => import('~/modules/Listing/widgets/listing-page/ui/ListingVideoPlayer.vue')
)

interface Props {
  listingId?: number
  listingCID?: string
}

const listingType = computed(() => (props.listingCID ? 'ALEAN' : 'REGULAR'))
const { isMobile } = useDevice()
const slideMs = 320
const slideIn = ref(import.meta.client && isMobile && listingFromCatalog.value)
const holdLoading = ref(slideIn.value)

onMounted(() => {
  const scrollTop = () => window.scrollTo(0, 0)
  if (!holdLoading.value) {
    scrollTop()
    return
  }
  window.setTimeout(() => {
    holdLoading.value = false
    slideIn.value = false
    nextTick(scrollTop)
  }, slideMs)
})

onBeforeRouteLeave(() => {
  const y = catalogScrollY.value
  if (!y)
    return
  const restore = () => window.scrollTo(0, y)
  useNuxtApp().hooks.hookOnce('page:loading:end', () => {
    requestAnimationFrame(() => requestAnimationFrame(restore))
  })
})

const {
  isLoading,
  mapLoaded,
  access,
  shouldLoadAdminPanel,
  document,
  galleyThumbsModalIsOpen,
  isMobileOrTablet
} = await useListingPage({
  ...(props.listingId && { listingId: props.listingId }),
  ...(props.listingCID && { listingCID: props.listingCID }),
  listingType: listingType.value
})

const listing = computed(() =>
  document.value?.source === 'MANUAL'
    ? document.value.listing
    : null
)
const currentListing = computed(() => document.value?.listing ?? null)

if (document.value?.source === 'ALEAN') {
  const hotel = document.value.listing
  useSeoMeta({
    title: hotel.HotelName,
    ogTitle: hotel.HotelName,
    description: `Онлайн-бронирование ${hotel.HotelName} в Абхазии, ${hotel.city.name} в Аура Тур. Номера для комфортного отдыха, расположение на карте, стоимость, отзывы посетителей, фото номеров и правила проживания на aura-tour-abkhazia.ru`,
    ogDescription: `Онлайн-бронирование ${hotel.HotelName} в Абхазии, ${hotel.city.name} в Аура Тур. Номера для комфортного отдыха, расположение на карте, стоимость, отзывы посетителей, фото номеров и правила проживания на aura-tour-abkhazia.ru`,
    ogImage: hotel.HotelImageList?.[0]?.Url
  })
} else if (document.value?.source === 'MANUAL') {
  const manualListing = document.value.listing
  useSeoMeta({
    title: manualListing.title,
    ogTitle: manualListing.title,
    description:
        manualListing.description || `${manualListing.title} - бронирование жилья в Абхазии`,
    ogDescription:
        manualListing.description || `${manualListing.title} - бронирование жилья в Абхазии`,
    ogImage: manualListing.photos?.[0]?.urlFull
  })
}
</script>

<template>
  <div :class="slideIn ? 'listing-sheet-in' : ''">
    <div v-if="isMobile && (isLoading || holdLoading)" class="wrapper pt-12" aria-busy="true" aria-label="Загрузка">
      <USkeleton class="mt-10 h-7 w-4/5 mb-6" />
      <USkeleton class="h-[250px]  w-full rounded-xl" />
      <USkeleton class="mt-5 h-7 w-3/5" />
      <USkeleton class="mt-4 h-4 w-1/2" />
      <USkeleton class="mt-8 h-4 w-full" />
      <USkeleton class="mt-2 h-4 w-full" />
      <USkeleton class="mt-2 h-4 w-2/3" />
    </div>

    <!-- Main Content -->
    <template v-else-if="currentListing">
      <div class="wrapper">
        <!-- Admin Panel -->
        <client-only>
          <Suspense>
            <ListingAdminPanel v-if="shouldLoadAdminPanel" />
          </Suspense>
        </client-only>

        <!-- Listing Header -->
        <ListingHeader />

        <section id="gallery" class="mb-8">
          <GalleryDesktopPreviews v-if="!isMobileOrTablet" />
          <GalleryMainSlider v-else />

          <!-- Gallery Modals -->
          <GalleryFullScreenModal />
          <GalleryThumbsModal v-if="galleyThumbsModalIsOpen" />
        </section>
      </div>

      <!-- Main Content Grid -->
      <div
        class="wrapper mt-8 grid grid-cols-1 gap-4 min-[951px]:grid-cols-[minmax(0,1fr)_340px] min-[951px]:gap-6"
      >
        <div class="min-w-0">
          <!-- Video Player (только для обычных листингов) -->
          <section
            v-if="listingType === 'REGULAR' && listing?.videos && listing.videos.length > 0"
            class="mb-8"
          >
            <client-only>
              <Suspense>
                <ListingVideoPlayer v-if="listing && listing.videos && listing.videos.length > 0" />
              </Suspense>
            </client-only>
          </section>

          <section v-if="listingType === 'REGULAR'" class="mb-8">
            <client-only>
              <Suspense>
                <VideoUploader v-if="access.fullAccess || access.isListingOwner" />
              </Suspense>
            </client-only>
          </section>

          <!-- Rooms -->
          <section id="rooms" class="mb-8 last:mb-0 md:mb-12 md:last:mb-0">
            <AleanRooms v-if="listingType === 'ALEAN'" />
            <ListingRooms v-else />
          </section>

          <!-- Description -->
          <section id="description" class="mb-8 last:mb-0 md:mb-12 md:last:mb-0">
            <AleanListingDescription v-if="listingType === 'ALEAN'" />
            <ListingDescription v-else />
          </section>

          <section id="reviews" class="mb-8 scroll-mt-24 last:mb-0 md:mb-12 md:last:mb-0">
            <ListingReviews />
          </section>

          <!-- Rules -->
          <section id="rules" class="mb-8 last:mb-0 md:mb-12 md:last:mb-0">
            <ListingRules hydrate-never />
          </section>

          <!-- Map -->
          <section id="map" class="mb-8 last:mb-0 md:mb-12 md:last:mb-0">
            <ListingYMap v-if="mapLoaded" />
            <div
              v-else
              class="flex h-[300px] flex-col items-center justify-center rounded-xl border border-neutral-300 bg-neutral-50"
            >
              <div
                class="h-10 w-10 animate-spin rounded-full border-2 border-primary-200 border-t-primary-700"
                role="status"
                aria-label="Загрузка карты"
              />
              <p class="mt-2">
                Загружаем карту...
              </p>
            </div>
          </section>
        </div>

        <!-- Right Column - Booking Form -->
        <div class="max-[950px]:order-first">
          <div class="static min-[951px]:sticky min-[951px]:top-16">
            <ListingBookingForm />
          </div>
        </div>
      </div>

      <section class="wrapper">
        <SimilarListings class="mt-12" />
      </section>

      <!-- Fixed menu for page mode -->
      <AncorsMenuFixed />
    </template>
  </div>
</template>

<style>
  .listing-sheet-in {
    position: fixed;
    z-index: 40;
    inset: 0;
    overflow: auto;
    background: #fff;
    animation: listing-sheet-in 0.32s cubic-bezier(0.32, 0.72, 0, 1);
  }

  @keyframes listing-sheet-in {
    from {
      transform: translateX(100%);
    }

    to {
      transform: translateX(0);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .listing-sheet-in {
      animation: none;
    }
  }
</style>
