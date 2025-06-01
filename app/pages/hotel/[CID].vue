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
	const {initListingData, aleanListing, mainListingData, updateListingPrices, getAleanAvailability} = useListing();
	const {galleyThumbsModalIsOpen} = useGallery()
	const {parseBookingRouteQuery} = useBooking();
	const {setListingBookingInfo, dateModal, listingBookingInfo} = useListingBooking();
	const {isMobileOrTablet} = useDevice();
	const authUser = useAuthUser();
	
	const access = computed(() => {
		const fullAccess = authUser.value && ['ADMIN', 'MANAGER'].includes(authUser.value.role);
		let isListingOwner: boolean = false;
		
		if (mainListingData.value.owner) {
			isListingOwner = authUser.value && authUser.value.id === mainListingData.value.owner.id;
		}
		
		return {fullAccess, isListingOwner}
	})
	
	const ListingAdminPanel = defineAsyncComponent(() => import('@/modules/Admin/Listing/components/ListingAdminPanel.vue'));
	
	const shouldLoadAdminPanel = computed(() => access.value.isListingOwner || access.value.fullAccess);
	
	await callOnce(async () => {
		const route = useRoute();
		const {CID} = route.params;
		
		const query = { ...route.query };
		
		const bookingQuery: IQueryBooking = parseBookingRouteQuery(query)
		const hotel = await $fetch<AleanHotelDescription>(`/api/alean/hotel/${CID}`);
		if (!hotel) {
			throw createError({
				statusCode: 404,
				statusMessage: 'Отель не найден',
			})
		}
		initListingData(hotel, bookingQuery, 'ALEAN');
		setListingBookingInfo(bookingQuery);
	})
	const dates = computed(() => {
		const {checkIn, checkOut} = dateModal.value;
		return {checkIn, checkOut};
	});
	
	onMounted(async () => {
		const {checkIn, checkOut, adults, childrenAges} = listingBookingInfo.value;
		if (checkIn && checkOut) {
			await getAleanAvailability({
				hotelCIDs: [aleanListing.value.CID],
				checkInDate: format(new Date(checkIn), 'yyyy-MM-dd'),
				checkOutDate: format(new Date(checkOut), 'yyyy-MM-dd'),
				adults,
            childrenAges
			})
		}
	})
	watch(listingBookingInfo, async ({checkIn, checkOut, adults, childrenAges}) => {
      if (!checkIn || !checkOut) return;
		await getAleanAvailability({
			hotelCIDs: [aleanListing.value.CID],
			checkInDate: format(new Date(checkIn), 'yyyy-MM-dd'),
			checkOutDate: format(new Date(checkOut), 'yyyy-MM-dd'),
			adults,
         childrenAges
		})
		await navigateTo({
			path: `/hotel/${aleanListing.value.CID}`,
			query: {
				checkIn: format(new Date(checkIn), 'yyyy-MM-dd'),
				checkOut: format(new Date(checkOut), 'yyyy-MM-dd'),
				adults: adults,
            childrenAges
			}
		})
	})
	
	useSeoMeta({
		title: aleanListing.value.HotelName,
		ogTitle: aleanListing.value.HotelName,
		description: `Онлайн-бронирование ${aleanListing.value.HotelName} в Абхазии, ${aleanListing.value.city.name} в Аура Тур. Номера для комфортного отдыха, расположение на карте, стоимость, отзывы посетителей, фото номеров и правила проживания на aura-tour-abkhazia.ru`,
		ogDescription: `Онлайн-бронирование ${aleanListing.value.HotelName} в Абхазии, ${aleanListing.value.city.name} в Аура Тур. Номера для комфортного отдыха, расположение на карте, стоимость, отзывы посетителей, фото номеров и правила проживания на aura-tour-abkhazia.ru`,
		ogImage: aleanListing.value?.HotelImageList?.[0]?.Url
	})
</script>

<template>
	<AncorsMenuFixed/>
	<div  id="scroll-container" class=" mb--12">
		<div class="bg-md3-surface py-1 mb-8">
			<MenuMain/>
		</div>
		<div class="wrapper">
			<client-only>
				<div class="mb-8">
					<ListingAdminPanel v-if="shouldLoadAdminPanel"/>
				</div>
			</client-only>
			<ListingHeader/>
			<GalleryDesktopPreviews v-if="!isMobileOrTablet" id="gallery"/>
			<GalleryMainSlider v-else id="gallery" />
			<ListingBookingForm target="sidebar" class="form-mobile"/>
			
		</div>
		<main class="listing wrapper">
			<div class="listing__content">
				<AleanRooms id="rooms"/>
				<AleanListingDescription id="about"/>
				<ListingRules id="rules"/>
				<ListingYMap id="map"/>
				<ListingReviews/>
			</div>
			<div class="listing__sidebar booking" v-if="!isMobileOrTablet">
				<div class="sidebar-sticky">
					<ListingBookingForm target="sidebar"/>
				</div>
			</div>
		</main>
      <div class="wrapper">
         <SimilarListings/>
      </div>
	</div>
	<GalleryFullScreenModal/>
	<GalleryThumbsModal/>
	<ListingBookingConfirmModal/>
</template>

<style scoped lang="scss">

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