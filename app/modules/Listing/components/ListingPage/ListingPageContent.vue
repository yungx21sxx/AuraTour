<script setup lang="ts">
	import type {IQueryBooking} from "~/modules/Booking/types/query.types";
	import useBooking from "~/modules/Booking/composables/useBooking";
	import { onBeforeUnmount } from "vue";
	import ListingHeader from "~/modules/Listing/components/ListingPage/ListingHeader.vue";
	import GalleryMainSlider from "~/modules/Listing/components/Gallery/GalleryMainSlider.vue"
	import GalleryFullScreenModal from "~/modules/Listing/components/Gallery/GalleryFullScreenModal.vue";
	import ListingDescription from "~/modules/Listing/components/ListingPage/ListingDescription.vue";
	import ListingRules from "~/modules/Listing/components/ListingPage/ListingRules.vue";
	import ListingRooms from "~/modules/Listing/components/ListingPage/ListingRooms.vue";
	import ListingYMap from "~/modules/Listing/components/ListingPage/ListingYMap.vue";
	import ListingBookingForm from "~/modules/Listing/components/ListingBooking/ListingBookingForm.vue";
	import SimilarListings from "~/modules/Listing/components/ListingPage/SimilarListings.vue";
	import useListing from "~/modules/Listing/composables/useListing";
	import useListingBooking from "~/modules/Listing/composables/useListingBooking";
	import ListingBookingConfirmModal from "~/modules/Listing/components/ListingBooking/ListingBookingConfirmModal.vue";
	import MenuMain from "~/modules/Menu/components/MenuMain.vue";
	import AncorsMenuFixed from "~/modules/Listing/components/ListingPage/Menu/AncorsMenuFixed.vue";
	import GalleryDesktopPreviews from "~/modules/Listing/components/Gallery/GalleryDesktopPreviews.vue";
	import GalleryThumbsModal from "~/modules/Listing/components/Gallery/GalleryThumbsModal.vue";
	import ListingReviews from "~/modules/Listing/components/ListingPage/ListingReviews.vue";
	import {useAuthUser} from "~/modules/Auth/composables/useAuthUser";
	import {mdiImage} from "@mdi/js";
	import BtnPrimary from "~/modules/Common/UI/BtnPrimary.vue";
	import useGallery from "~/modules/Listing/composables/useGallery";
	import useStatistics from "~/modules/Common/useStatistics";
	import {generateSeoDescription} from "~/modules/Listing/utils/description";
	import TestBookingCalendar from "~/modules/Admin/Listing/components/TestBookingCalendar.vue";
	import {format} from "date-fns";
   import type {FiltersDTO} from "~/modules/Search/types/dto.types";
   import useMapCatalog from "~/modules/Search/composables/useMapCatalog";
   import useFilters from "~/modules/Search/composables/useFilters";
   import useCatalog from "~/modules/Search/composables/useCatalog";
   import UpdateScoreForm from "~/modules/Admin/Listing/components/UpdateScoreForm.vue";

	interface Props {
		target: 'page' | 'modal';
		listingId: number;
	}

	const props = defineProps<Props>();

	const VideoUploader = defineAsyncComponent(() => import('~/modules/Admin/Listing/components/VideoUploader.vue'));
	const ListingVideoPlayer = defineAsyncComponent(() => import('~/modules/Listing/components/ListingPage/ListingVideoPlayer.vue'));
	const {isMobileOrTablet} = useDevice();
	const authUser = useAuthUser();
   const {parseQueryParams, filtersModalIsOpen, fetchBookingFilters, chosenFilters, filtersInitData} = useFilters();
   const {getRedirectPath} = useCatalog()

	
	const {parseBookingRouteQuery, bookingModals, peopleCount: bookingPeopleCount, setBookingQuery} = useBooking();
	const {setListingBookingInfo, dateModal, peopleCount} = useListingBooking();
	const {initListingData, updateListingPrices, queryForGoBack, listing} = useListing();
	
	const isLoading = ref(false);
	const error = ref<Error | null>(null);
	
	// Переменные для очистки watchers и ресурсов
	const stopWatchers: (() => void)[] = [];
	
	// For page mode - server-side rendering
	let data, serverError;
   const loadMap = ref(false);
	if (props.target === 'page') {
		const route = useRoute();
		const query = { ...route.query };
		queryForGoBack.value = query;
		
		const bookingQuery: IQueryBooking = parseBookingRouteQuery(query);

      await callOnce(async () => {
         const listing = await $fetch(`/api/listing/${props.listingId}`);

         if (!listing) {
            throw createError({
               statusCode: 404,
               statusMessage: 'Отель не найден',
            })
         }

         initListingData(listing as any, bookingQuery);
         setListingBookingInfo(bookingQuery);
         loadMap.value = true
      })
	}


	// For modal mode - client-side loading
	onMounted(async () => {
		if (props.target === 'modal') {
			try {
				isLoading.value = true;
				
				// Get booking info from useBooking composable
				const bookingInfo: IQueryBooking = {
					checkIn: bookingModals.value.date.from || null,
					checkOut: bookingModals.value.date.to || null,
					adults: bookingPeopleCount.value.adults,
					children: bookingPeopleCount.value.children,
					childrenAges: bookingPeopleCount.value.childrenAges
				};

            await new Promise((r) => setTimeout(r, 400));
				
				// Fetch listing data
				const listingData = await $fetch(`/api/listing/${props.listingId}`);
				
				if (!listingData) {
					error.value = new Error('Объект не найден');
					return;
				}
				
				// Initialize listing data
				await initListingData(listingData as any, bookingInfo);
				setListingBookingInfo(bookingInfo);
				
			} catch (err) {
				error.value = err as Error;
			} finally {
				isLoading.value = false;
            await new Promise((r) => setTimeout(r, 2000));
            loadMap.value = true
			}
		}
	});
	
	const dates = computed(() => {
		const {checkIn, checkOut} = dateModal.value;
		return {checkIn, checkOut};
	});

   function cleanObject(obj: Record<string, any>): Record<string, any> {
      const result: Record<string, any> = {};

      for (const key in obj) {
         const value = obj[key];

         if (value === null) continue;
         if (Array.isArray(value) && value.length === 0) continue;

         result[key] =
             typeof value === "object" && !Array.isArray(value)
                 ? cleanObject(value)
                 : value;
      }

      return result;
   }
	
	// Only watch for page mode
	const datesWatcherStop = watch([dates, peopleCount], async ([{checkIn, checkOut}, peapleCount]) => {
         const route = useRoute();
			if (checkIn && checkOut) {
				updateListingPrices(checkIn, checkOut, peapleCount);
            if (props.target === "page") {
               await navigateTo({
                  path: `/listing/${listing.value.id}`,
                  query: {
                     checkIn: format(new Date(checkIn), 'yyyy-MM-dd'),
                     checkOut: format(new Date(checkOut), 'yyyy-MM-dd'),
                     adults: peapleCount.adults.toString(),
                     children: peapleCount.children.toString(),
                     childrenAges: peapleCount.childrenAges.map(age => age?.toString() || ''),
                  }
               })
            } else if (props.target === 'modal' && route.fullPath === '/') {
               setBookingQuery({
                  checkIn, checkOut, ...peapleCount
               })
            }
			}
		}, {deep: true})
	
	stopWatchers.push(datesWatcherStop);

	
	const access = computed(() => {
		const fullAccess = authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role);
		let isListingOwner: boolean = false;
		
		if (listing.value?.owner) {
			isListingOwner = !!(authUser.value && authUser.value.id === listing.value.owner.id);
		}
		
		return {fullAccess, isListingOwner}
	})
	
	const ListingAdminPanel = defineAsyncComponent(() => import('@/modules/Admin/Listing/components/ListingAdminPanel.vue'));
	
	const shouldLoadAdminPanel = computed(() => !!(access.value.isListingOwner || access.value.fullAccess));
	
	onMounted(() => {
		if (!access.value.isListingOwner && !access.value.fullAccess) {
			const {incrementStatistic} = useStatistics()
			incrementStatistic('views', listing.value?.id)
		}
	})
	
	// Очистка ресурсов при уничтожении компонента
	onBeforeUnmount(() => {
		// Останавливаем все watchers
		stopWatchers.forEach(stop => {
			if (typeof stop === 'function') {
				stop();
			}
		});
		stopWatchers.length = 0;
		
		// Дополнительная очистка для модального режима
		if (props.target === 'modal') {
			// Очищаем данные листинга для освобождения памяти
			try {
				// Здесь можно добавить дополнительную очистку если необходимо
			} catch (e) {
				console.warn('Ошибка при очистке ресурсов:', e);
			}
		}
	});
	
	// SEO meta only for page mode
	if (props.target === 'page') {
		useSeoMeta({
			title: listing.value.title,
			description: generateSeoDescription(listing.value as any),
			ogTitle: listing.value.title,
			ogDescription: generateSeoDescription(listing.value as any),
			ogImage: 'https://aura-tour-abkhazia.ru' + listing.value.photos[0]?.urlFull,
		})
		
		const hasRooms = listing.value.rooms.length > 0;
		const minPrice = hasRooms
			? Math.min(...listing.value.rooms.map(r => r.minPrice))
			: listing.value.minPrice;
		
		const schemaOrg = computed(() => {
			if (listing.value.manager) {
				return {
					"@context": "https://schema.org",
					"@type": hasRooms ? "Hotel" : "LodgingBusiness",
					"name": listing.value.title,
					"description": generateSeoDescription(listing.value as any),
					"url": `https://aura-tour-abkhazia.ru/listing/${listing.value.id}`,
					"image": 'https://aura-tour-abkhazia.ru' + listing.value.photos[0]?.urlFull,
					"address": {
						"@type": "PostalAddress",
						"streetAddress": listing.value?.address,
						"addressLocality": listing.value.city?.name,
						"addressCountry": "Абхазия",
						"addressRegion": "Абхазия",
					},
					"geo": {
						"@type": "GeoCoordinates",
						"latitude": listing.value.latitude,
						"longitude": listing.value.longitude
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
						"url": `https://aura-tour-abkhazia.ru/listing/${listing.value.id}`
					},
					"offers": {
						"@type": "AggregateOffer",
						"lowPrice": listing.value.rooms.length > 0 ? Math.min(...listing.value.rooms.map(room => room.minPrice)) : listing.value.minPrice,
						"highPrice": listing.value.rooms.length > 0 ? Math.max(...listing.value.rooms.map(room => room.minPrice)) : listing.value.minPrice,
						"priceCurrency": "RUB",
						"offers": listing.value.rooms.map(room => ({
							"@type": "Offer",
							"name": room?.name,
							"price": room.minPrice,
							"priceCurrency": "RUB",
							"itemOffered": {
								"@type": "HotelRoom",
								"name": room?.name,
								"numberOfRooms": 1,
								"occupancy": {
									"@type": "QuantitativeValue",
									"minValue": 1,
									"maxValue": room.places
								},
								"amenityFeature": room.amenities.map(amenity => ({
									"@type": "LocationFeatureSpecification",
									"name": amenity,
									"value": true
								}))
							}
						}))
					},
					"contactPoint": {
						"@type": "ContactPoint",
						"name": listing.value?.manager?.name,
						"telephone": listing.value?.manager?.phone,
						"contactType": "customer service"
					},
					"telephone": listing.value.manager.phone,
					"amenityFeature": listing.value.amenities.map(amenity => ({
						"@type": "LocationFeatureSpecification",
						"name": amenity,
						"value": true
					})),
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
								"name": listing.value.city?.name,
								"item": `https://aura-tour-abkhazia.ru/${listing.value.city.slug}`
							},
							{
								"@type": "ListItem",
								"position": 3,
								"name": listing.value.id,
								"item": `https://aura-tour-abkhazia.ru/${listing.value.id}`
							}
						]
					},
					"openingHours": "Mo-Su 00:00-24:00",
				}
			}
			return {}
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
			robots: !!hasRooms,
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
		<p>Ошибка загрузки объекта</p>
	</div>
	
	<div v-else-if="listing && listing.id" :style="{
      marginTop: props.target === 'page' ? '0' : '-16px',
	}">
		<AncorsMenuFixed v-if="props.target === 'page'"/>
		<div id="scroll-container" >
			<div v-if="props.target === 'page'" class="bg-md3-surface md:py-1 mb-6">
				<MenuMain/>
			</div>
			<div class="wrapper">
				<client-only>
               <div class="mb-8">
                  <ListingAdminPanel v-if="shouldLoadAdminPanel"/>
               </div>
				</client-only>
				<ListingHeader/>
				<GalleryDesktopPreviews v-if="!isMobileOrTablet && listing.photos && listing.photos.length > 0" id="gallery"/>
				<GalleryMainSlider v-else-if="isMobileOrTablet && listing.photos && listing.photos.length > 0" id="gallery" />
			</div>
			
			<main class="listing wrapper">
				<div class="listing__content">
					<client-only>
						<VideoUploader v-if="access.fullAccess || access.isListingOwner"/>
						<ListingVideoPlayer v-else-if="listing.videos && listing.videos.length > 0"/>
					</client-only>
               <UpdateScoreForm class="mb-6" v-if="authUser?.role === 'ADMIN'"/>
					<ListingBookingForm target="sidebar" class="form-mobile"/>
					<ListingRooms id="rooms" />
					<ListingDescription id="about"/>
					<ListingRules id="rules"/>
               <ListingYMap v-if="loadMap" id="map"/>
					<ListingReviews id="reviews"/>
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
			<GalleryFullScreenModal/>
			<GalleryThumbsModal/>
			<ListingBookingConfirmModal/>
		</div>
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
	
	@media screen and (max-width: 630px) {
		.bg-gray {
			padding-top: 0;
		}
		
		.listing {
			margin-top: 16px !important;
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
		margin-top: 16px;
		display: grid;
		grid-template-columns: 1fr 340px;
		gap: 24px;
	}
</style>