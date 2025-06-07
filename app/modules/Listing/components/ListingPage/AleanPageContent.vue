<script setup lang="ts">
import { format } from 'date-fns'
import MenuMain from "~/modules/Menu/components/MenuMain.vue";
import AncorsMenuFixed from "~/modules/Listing/components/ListingPage/Menu/AncorsMenuFixed.vue";
import ListingHeader from "~/modules/Listing/components/ListingPage/ListingHeader.vue";
import useListing from "~/modules/Listing/composables/useListing";
import type {IQueryBooking} from "~/modules/Booking/types/query.types";
import useGallery from "~/modules/Listing/composables/useGallery";
import useBooking from "~/modules/Booking/composables/useBooking";
import useListingBooking from "~/modules/Listing/composables/useListingBooking";
import GalleryDesktopPreviews from "~/modules/Listing/components/Gallery/GalleryDesktopPreviews.vue";
import GalleryMainSlider from "~/modules/Listing/components/Gallery/GalleryMainSlider.vue";
import GalleryFullScreenModal from "~/modules/Listing/components/Gallery/GalleryFullScreenModal.vue";
import GalleryThumbsModal from "~/modules/Listing/components/Gallery/GalleryThumbsModal.vue";
import ListingBookingConfirmModal from "~/modules/Listing/components/ListingBooking/ListingBookingConfirmModal.vue";
import ListingYMap from "~/modules/Listing/components/ListingPage/ListingYMap.vue";
import ListingBookingForm from "~/modules/Listing/components/ListingBooking/ListingBookingForm.vue";
import AleanRooms from "~/modules/Listing/components/Alean/AleanRooms.vue";
import {useAuthUser} from "~/modules/Auth/composables/useAuthUser";
import AleanListingDescription from "~/modules/Listing/components/Alean/AleanListingDescription.vue";
import ListingRules from "~/modules/Listing/components/ListingPage/ListingRules.vue";
import ListingReviews from "~/modules/Listing/components/ListingPage/ListingReviews.vue";
import type {AleanHotelDescription} from "#shared/types/response/alean.response";
import SimilarListings from "~/modules/Listing/components/ListingPage/SimilarListings.vue";
import UpdateScoreForm from "~/modules/Admin/Listing/components/UpdateScoreForm.vue";
import useStatistics from "~/modules/Common/useStatistics";
const {initListingData, aleanListing, mainListingData, updateListingPrices, getAleanAvailability} = useListing();
const {galleyThumbsModalIsOpen} = useGallery()
const {parseBookingRouteQuery, setBookingQuery} = useBooking();
const {setListingBookingInfo, dateModal, listingBookingInfo} = useListingBooking();
const {isMobileOrTablet} = useDevice();
const authUser = useAuthUser();


interface Props {
   target: 'page' | 'modal';
   listingCID: string;
}

const props = defineProps<Props>();

const isLoading = ref(false);
const error = ref<Error | null>(null);


const access = computed(() => {
   const fullAccess = authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role);
   let isListingOwner: boolean = false;

   if (mainListingData.value?.owner) {
      isListingOwner = !!(authUser.value && authUser.value.id === mainListingData.value.owner.id);
   }

   return {fullAccess, isListingOwner}
})

const ListingAdminPanel = defineAsyncComponent(() => import('@/modules/Admin/Listing/components/ListingAdminPanel.vue'));

const shouldLoadAdminPanel = computed(() => access.value.isListingOwner || access.value.fullAccess);

const mapLoaded = ref(false);
// For page mode - server-side rendering
if (props.target === 'page') {
   await callOnce(async () => {
      const route = useRoute();
      const query = { ...route.query };

      const bookingQuery: IQueryBooking = parseBookingRouteQuery(query)
      const hotel = await $fetch<AleanHotelDescription>(`/api/alean/hotel/${props.listingCID}`);
      if (!hotel) {
         throw createError({
            statusCode: 404,
            statusMessage: 'Отель не найден',
         })
      }

      if (!access.value.isListingOwner && !access.value.fullAccess) {
         const {incrementStatistic} = useStatistics()
         try {
            await incrementStatistic('views', hotel?.id)
         } catch (e) {
            console.log(e)
         }

      }
      initListingData(hotel, bookingQuery, 'ALEAN');
      setListingBookingInfo(bookingQuery);
      mapLoaded.value = true
   })
}
const dates = computed(() => {
   const {checkIn, checkOut} = dateModal.value;
   return {checkIn, checkOut};
});

// For modal mode - client-side loading


onMounted(async () => {
   if (props.target === 'modal') {
      try {
         isLoading.value = true;
         
         // Get booking info from useBooking composable
         const {bookingModals, peopleCount: bookingPeopleCount} = useBooking();
         const bookingInfo: IQueryBooking = {
            checkIn: bookingModals.value.date.from || null,
            checkOut: bookingModals.value.date.to || null,
            adults: bookingPeopleCount.value.adults,
            children: bookingPeopleCount.value.children,
            childrenAges: bookingPeopleCount.value.childrenAges
         };
         await new Promise((r) => setTimeout(r, 400));
         // Fetch hotel data
         const hotel = await $fetch<AleanHotelDescription>(`/api/alean/hotel/${props.listingCID}`);
         
         if (!hotel) {
            error.value = new Error('Отель не найден');
            return;
         }

         
         // Initialize listing data
         initListingData(hotel, bookingInfo, 'ALEAN');
         setListingBookingInfo(bookingInfo);


         if (!access.value.isListingOwner && !access.value.fullAccess) {
            const {incrementStatistic} = useStatistics()
            incrementStatistic('views', aleanListing.value?.id)
         }
         
      } catch (err) {
         error.value = err as Error;
      } finally {
         isLoading.value = false;
         await new Promise((r) => setTimeout(r, 2000));
         mapLoaded.value = true;
      }
   }
   
   // Load availability for both modes
   if (props.target === 'page' || (props.target === 'modal' && !error.value)) {
      const {checkIn, checkOut, adults, childrenAges} = listingBookingInfo.value;
      if (checkIn && checkOut && aleanListing.value?.CID) {
         await getAleanAvailability({
            hotelCIDs: [aleanListing.value.CID],
            checkInDate: format(new Date(checkIn), 'yyyy-MM-dd'),
            checkOutDate: format(new Date(checkOut), 'yyyy-MM-dd'),
            adults,
            childrenAges
         })
      }
   }
})
// Only watch for page mode

const datesWatcher = watch(listingBookingInfo, async ({checkIn, checkOut, adults, childrenAges}) => {
   if (!checkIn || !checkOut) return;
   const route = useRoute();
   await getAleanAvailability({
      hotelCIDs: [aleanListing.value.CID],
      checkInDate: format(new Date(checkIn), 'yyyy-MM-dd'),
      checkOutDate: format(new Date(checkOut), 'yyyy-MM-dd'),
      adults,
      childrenAges
   })
   if (props.target === 'page') {
      await navigateTo({
         path: `/hotel/${aleanListing.value.CID}`,
         query: {
            checkIn: format(new Date(checkIn), 'yyyy-MM-dd'),
            checkOut: format(new Date(checkOut), 'yyyy-MM-dd'),
            adults: adults,
            childrenAges
         }
      })
   } else if (props.target === 'modal') {
      setBookingQuery({
         checkIn, checkOut, adults, childrenAges
      })
   }
})

onBeforeUnmount(() => {
   datesWatcher.stop();
})


// SEO meta only for page mode
if (props.target === 'page') {
   useSeoMeta({
      title: aleanListing.value.HotelName,
      ogTitle: aleanListing.value.HotelName,
      description: `Онлайн-бронирование ${aleanListing.value.HotelName} в Абхазии, ${aleanListing.value.city.name} в Аура Тур. Номера для комфортного отдыха, расположение на карте, стоимость, отзывы посетителей, фото номеров и правила проживания на aura-tour-abkhazia.ru`,
      ogDescription: `Онлайн-бронирование ${aleanListing.value.HotelName} в Абхазии, ${aleanListing.value.city.name} в Аура Тур. Номера для комфортного отдыха, расположение на карте, стоимость, отзывы посетителей, фото номеров и правила проживания на aura-tour-abkhazia.ru`,
      ogImage: aleanListing.value?.HotelImageList?.[0]?.Url
   })
   
   // Добавляем Schema.org разметку
   const hasRooms = aleanListing.value.RoomCategoryList && aleanListing.value.RoomCategoryList.length > 0;
   
   // Определяем минимальную цену
   let minPrice = 0;
   let maxPrice = 0;
   
   if (hasRooms && aleanListing.value.RoomCategoryList && aleanListing.value.RoomCategoryList.length > 0) {
      const prices = aleanListing.value.RoomCategoryList.map(room => room.minPrice || 0);
      minPrice = Math.min(...prices);
      maxPrice = Math.max(...prices);
   }
   
   const schemaOrg = computed(() => {
      return {
         "@context": "https://schema.org",
         "@type": "Hotel",
         "name": aleanListing.value.HotelName,
         "description": `Онлайн-бронирование ${aleanListing.value.HotelName} в Абхазии, ${aleanListing.value.city.name} в Аура Тур. Номера для комфортного отдыха, расположение на карте, стоимость, отзывы посетителей, фото номеров и правила проживания на aura-tour-abkhazia.ru`,
         "url": `https://aura-tour-abkhazia.ru/hotel/${aleanListing.value.CID}`,
         "image": aleanListing.value?.HotelImageList?.[0]?.Url,
         "address": {
            "@type": "PostalAddress",
            "streetAddress": aleanListing.value.Address,
            "addressLocality": aleanListing.value.city?.name,
            "addressCountry": "Абхазия",
            "addressRegion": "Абхазия",
         },
         "geo": {
            "@type": "GeoCoordinates",
            "latitude": aleanListing.value.latitude,
            "longitude": aleanListing.value.longitude
         },
         "priceSpecification": {
            "@type": "PriceSpecification",
            "price": minPrice,
            "priceCurrency": "RUB",
            "priceValidUntil": "2025-12-31"
         },
         "makesOffer": {
            "@type": "Offer",
            "price": minPrice,
            "priceCurrency": "RUB",
            "availability": "https://schema.org/InStock",
            "validFrom": new Date().toISOString(),
            "url": `https://aura-tour-abkhazia.ru/hotel/${aleanListing.value.CID}`
         },
         "offers": hasRooms ? {
            "@type": "AggregateOffer",
            "lowPrice": minPrice,
            "highPrice": maxPrice,
            "priceCurrency": "RUB",
           // ... existing code ...
         "offers": hasRooms ? {
            "@type": "AggregateOffer",
            "lowPrice": minPrice,
            "highPrice": maxPrice,
            "priceCurrency": "RUB",
            "offers": aleanListing.value.RoomCategoryList?.map(room => ({
               "@type": "Offer",
               "name": room.RoomCategoryName || room.RoomCategoryShortName,
               "price": room.minPrice,
               "priceCurrency": "RUB",
               "itemOffered": {
                  "@type": "HotelRoom",
                  "name": room.RoomCategoryName || room.RoomCategoryShortName,
                  "description": room.RoomCategoryDescription || room.Announcement,
                  "numberOfRooms": parseInt(room.Quantity || "1"),
                  "occupancy": {
                     "@type": "QuantitativeValue",
                     "minValue": parseInt(room.BaseSeatQuantity || "1"),
                     "maxValue": parseInt(room.BaseSeatQuantity || "1") + parseInt(room.ExtSeatQuantity || "0") || 2
                  },
                  "floorSize": room.RoomArea ? {
                     "@type": "QuantitativeValue",
                     "value": parseFloat(room.RoomArea),
                     "unitCode": "MTK"
                  } : undefined,
                  "amenityFeature": room.InteriorList?.map(amenity => ({
                     "@type": "LocationFeatureSpecification",
                     "name": amenity.Name,
                     "value": true
                  })) || [],
                  "image": room.RoomImageList?.map(img => img.Url) || []
               }
            })) || []
         } : {},
// ... existing code ...
         } : {},
         "breadcrumb": {
            "@type": "BreadcrumbList",
            "itemListElement": [
               {
                  "@type": "ListItem",
                  "position": 1,
                  "name": "Главная",
                  "item": "https://aura-tour-abkhazia.ru"
               },
               {
                  "@type": "ListItem",
                  "position": 2,
                  "name": aleanListing.value.city?.name,
                  "item": `https://aura-tour-abkhazia.ru/${aleanListing.value.city.slug}`
               },
               {
                  "@type": "ListItem",
                  "position": 3,
                  "name": aleanListing.value.HotelName,
                  "item": `https://aura-tour-abkhazia.ru/hotel/${aleanListing.value.CID}`
               }
            ]
         },
         "openingHours": "Mo-Su 00:00-24:00",
      }
   });
   
   useHead({
      script: [
         {
            type: 'application/ld+json',
            innerHTML: JSON.stringify(schemaOrg.value)
         }
      ]
   })
   
   defineRouteRules({
      robots: true,
   })
}
</script>

<template>
   <div v-if="props.target === 'modal' && isLoading" class="skeleton-container wrapper">
      <!-- Skeleton loaders for modal mode -->
      <div class="skeleton-header"></div>
      <div class="skeleton-gallery"></div>
      <div class="skeleton-content">
         <div class="skeleton-text"></div>
         <div class="skeleton-text"></div>
         <div class="skeleton-text"></div>
      </div>
   </div>
   
   <div v-else-if="props.target === 'modal' && error" class="error-container">
      <p>Ошибка загрузки отеля</p>
   </div>
   
   <div v-else-if="aleanListing && aleanListing.CID" :style="{
      marginTop: props.target === 'page' ? '0' : '-16px',
	}">
      <AncorsMenuFixed v-if="props.target === 'page'"/>
      <div id="scroll-container" class="mb--12">
         <div v-if="props.target === 'page'" class="bg-md3-surface py-1 mb-8">
            <MenuMain/>
         </div>
         <div class="wrapper">
            <client-only>
               <div class="mb-8">
                  <ListingAdminPanel v-if="shouldLoadAdminPanel"/>
               </div>
            </client-only>
            <ListingHeader/>
            <GalleryDesktopPreviews v-if="!isMobileOrTablet && aleanListing.HotelImageList && aleanListing.HotelImageList.length > 0" id="gallery"/>
            <GalleryMainSlider v-else-if="isMobileOrTablet && aleanListing.HotelImageList && aleanListing.HotelImageList.length > 0" id="gallery" />
            <ListingBookingForm target="sidebar" class="form-mobile"/>
         </div>
         <main class="listing wrapper">
            <div class="listing__content">
               <UpdateScoreForm class="mb-6" v-if="authUser?.role === 'ADMIN'"/>
               <AleanRooms id="rooms"/>
               <AleanListingDescription id="about"/>
               <ListingRules id="rules"/>
               <ListingYMap v-if="mapLoaded" id="map"/>
               <ListingReviews/>
            </div>
            <div class="listing__sidebar booking" v-if="!isMobileOrTablet">
               <div class="sidebar-sticky">
                  <ListingBookingForm target="sidebar"/>
               </div>
            </div>
         </main>
         <div class="wrapper" v-if="target === 'page'">
            <SimilarListings class="pb-8"/>
         </div>
      </div>
      <GalleryFullScreenModal/>
      <GalleryThumbsModal/>
      <ListingBookingConfirmModal/>
   </div>
   
   <div v-else-if="props.target === 'modal'" class="skeleton-container wrapper">
      <!-- Additional skeleton loader for modal mode when data is not loaded yet -->
      <div class="skeleton-header"></div>
      <div class="skeleton-gallery"></div>
      <div class="skeleton-content">
         <div class="skeleton-text"></div>
         <div class="skeleton-text"></div>
         <div class="skeleton-text"></div>
      </div>
   </div>
</template>

<style scoped lang="scss">
.skeleton-container {
   padding: 20px;
}

.skeleton-header {
   height: 60px;
   background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
   background-size: 200% 100%;
   animation: loading 1.5s infinite;
   border-radius: 8px;
   margin-bottom: 20px;
}

.skeleton-gallery {
   height: 300px;
   background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
   background-size: 200% 100%;
   animation: loading 1.5s infinite;
   border-radius: 8px;
   margin-bottom: 20px;
}

.skeleton-content {
   .skeleton-text {
      height: 20px;
      background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
      background-size: 200% 100%;
      animation: loading 1.5s infinite;
      border-radius: 4px;
      margin-bottom: 12px;
      
      &:nth-child(1) { width: 80%; }
      &:nth-child(2) { width: 60%; }
      &:nth-child(3) { width: 90%; }
   }
}

.error-container {
   padding: 20px;
   text-align: center;
   color: #e74c3c;
}

@keyframes loading {
   0% {
      background-position: 200% 0;
   }
   100% {
      background-position: -200% 0;
   }
}

.sidebar-sticky {
   position: sticky;
   top: 80px;
}
.menu-main {
   background: #fff; padding: 4px 0; margin-bottom: 32px;

   @media screen and (max-width: 630px) {
      margin-bottom: 20px;
   }
}
//.bg-gray {
//	background: #F7F8F9;
//}
@media screen and (max-width: 630px) {
   .bg-gray {
      padding-top: 0;

   }

   .listing {
      grid-template-columns: 1fr !important;

   }
}

.order {
   display: none;
   z-index: 100;
   position: fixed;
   bottom: 0;
   left: 0;
   right: 0;
   background: #FFFFFF;
   box-shadow: 5px 5px 10px #6a6d81;
   &__body {
      display: flex;
      justify-content: center;
      align-items: center;
      margin: 16px 8px;

      gap: 32px;
   }

}
.form-mobile {
   display: none;
}
@media screen and (max-width: 1100px) {
   .form-mobile {
      display: block;
   }
   .listing {
      display: block !important;
      &__sidebar {
         display: none;
      }
   }
   .order {
      display: block;
   }
}
.listing {
   margin-top: 32px;
   display: grid;
   grid-template-columns: 1fr 340px;
   gap: 24px;
}


</style>