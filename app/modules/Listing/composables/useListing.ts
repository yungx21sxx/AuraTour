
import type {IQueryBooking} from "~/modules/Booking/types/query.types";
import {calculatePrices} from "~/modules/Listing/utils/calculatePrices";
import type {MainListingData, ManualListingDataResponse} from "#shared/types/response/listing.response";
import type {AleanHotelDescription} from "#shared/types/response/alean.response";
import {PriceUtils} from '#shared/utils/price.utils'
import type {ReservationAbodeTable, ReservationParams} from "#shared/types/server/alean.soap";

type RoomCIDWithPriceAndAmount = {
	RoomCategoryCID: string
	Line: string
	Amount: string
	Begin: string
	End: string
	Confirm: string
	Request: string
	Cost: string
	ActionsID: string
}


type HotelServiceList = Array<{
	ServiceID: string
	ServiceTypeCID: string
	ServiceTypeName: string
	CID: string
	Name: string
	ServiceMethod: string
}>

export default () => {
	const listing = useState<ManualListingDataResponse>('manual-listing-data');
	const aleanListing = useState<AleanHotelDescription>('alean-listing-data');
	const listingSourceType = useState<'MANUAL' | 'ALEAN'>('source-type',() => 'MANUAL')
	const queryForGoBack = useState();
	const availableRoomsWithPrices = useState<RoomCIDWithPriceAndAmount[]>('available-rooms', () => []);
	const availabilityLoadError = useState<boolean>('availability-load-error', () => false);
	const availabilityLoading = useState<boolean>('availability-loading', () => false);
	const hotelAvailableServices = useState<HotelServiceList>('hotel-services', () => []);

	const mainListingData = computed(() => {
		return listingSourceType.value === 'MANUAL' ? listing.value : aleanListing.value;
	})

	const priceUtils = new PriceUtils()
	function initListingData(listingResponse: ManualListingDataResponse, bookingQuery?: IQueryBooking, sourceType?: 'MANUAL'): void;
	function initListingData(listingResponse: AleanHotelDescription, bookingQuery?: IQueryBooking, sourceType?: 'ALEAN'): void;

// Функция
	async function initListingData(
		listingResponse: ManualListingDataResponse | AleanHotelDescription,
		bookingQuery?: IQueryBooking,
		sourceType: 'MANUAL' | 'ALEAN' = 'MANUAL'
	) {
		try {
			const hasDates = !!(bookingQuery?.checkIn && bookingQuery?.checkOut)

			if (sourceType === 'MANUAL') {
				const manual = listingResponse as ManualListingDataResponse;

				if (hasDates) {
					const {checkIn, checkOut} = bookingQuery!;
					manual.calculatedPrices = priceUtils.calculateManualPrices(
						manual.pricePeriods, manual.minPrice, checkIn, checkOut
					)

					if (manual.rooms.length > 0) {
						manual.rooms.forEach(room => {
							room.calculatedPrices = priceUtils.calculateManualPrices(
								room.pricePeriods, room.minPrice, checkIn, checkOut
							)
						})
					}
				}

				listing.value = manual;

			} else {
				const alean = listingResponse as AleanHotelDescription;
				aleanListing.value = alean;
			}

			listingSourceType.value = sourceType;

		} catch (e) {
			throw createError({ statusCode: 404, message: 'Объект не найден' });
		}
	}
	async function getAleanAvailability(reservationParams: ReservationParams) {
		try {
			availabilityLoading.value = true;
			availabilityLoadError.value = false;
			const availableRooms = await $fetch<ReservationAbodeTable>('/api/alean/availability', {
				method: 'POST',
				body: reservationParams
			})
			if (!availableRooms) {
				availabilityLoadError.value = true;
				availabilityLoading.value = false;
				return;
			}
			const RoomCIDsWithPrices: RoomCIDWithPriceAndAmount[] = []
			for (let i = 0; i < aleanListing.value.RoomCategoryList.length; i++) {
			  const RoomCategory = aleanListing.value.RoomCategoryList[i];
			  console.log(RoomCategory.RoomCategoryName);
			  const RoomCategoryFromReservationAdobeTable = availableRooms.RoomCategoryList.RoomCategory.find(
				  room => room.CID === RoomCategory.RoomCategoryCID
			  )
			  if (!RoomCategoryFromReservationAdobeTable) {
				continue;
			  }

			  const RoomOffersWithRoomData = availableRooms.OfferList.Offer.find(offer => offer.RoomCategoryID === RoomCategoryFromReservationAdobeTable.RoomCategoryID);

			  const RoomOffer = RoomOffersWithRoomData?.VisitList?.Visit[0];
			  if (!RoomOffer) {
				continue;
			  }
			  RoomCIDsWithPrices.push({
				RoomCategoryCID: RoomCategory.RoomCategoryCID,
				...RoomOffer
			  })
			}
			hotelAvailableServices.value = availableRooms.ServiceList ? availableRooms.ServiceList.Service : [];
			availableRoomsWithPrices.value = RoomCIDsWithPrices;
			aleanListing.value.RoomCategoryList = aleanListing.value.RoomCategoryList
				.map((room) => {
					const calculatedPrices = availableRoomsWithPrices.value.find(
						(price) =>
							price.RoomCategoryCID === room.RoomCategoryCID
					)
					if (!calculatedPrices) {
						return {
							...room,
							calculatedPrices: null
						}
					}
					const nightsCount = calculateNights(
						reservationParams.checkInDate,
						reservationParams.checkOutDate
					)
					return {
						...room,
						calculatedPrices: {
							totalPrice: Math.trunc(parseFloat(calculatedPrices.Cost)),
							dailyPrice: Math.trunc(parseFloat(calculatedPrices.Cost) / nightsCount),
							amount: parseInt(calculatedPrices.Amount),
							nightsCount
						}
					}
				})
				.sort((a, b) => {
					const priceA = a?.calculatedPrices?.totalPrice ?? Infinity
					const priceB = b?.calculatedPrices?.totalPrice ?? Infinity
					return priceA - priceB
				})
		} catch (e) {
			console.log(e);
			availabilityLoadError.value = true;
			availableRoomsWithPrices.value = [];
			aleanListing.value.RoomCategoryList?.forEach(i => i.calculatedPrices = null);
		} finally {
			availabilityLoading.value = false;
		}
		
	}
	async function updateListingPrices(checkIn: Date, checkOut: Date) {
		const hasDates = !!(checkIn && checkOut);
		if (listingSourceType.value === 'MANUAL') {
			const {pricePeriods, minPrice} = listing.value;
			if (hasDates) {
				listing.value.calculatedPrices = priceUtils.calculateManualPrices(
					pricePeriods, minPrice, checkIn, checkOut
				);
				if (listing.value.rooms.length > 0) {
					listing.value.rooms.forEach(room => {
						room.calculatedPrices = priceUtils.calculateManualPrices(
							room.pricePeriods, room.minPrice, checkIn, checkOut
						);
					});
				}
			}
		}
	}

	return {
		listing,
		aleanListing,
		hotelAvailableServices,
		listingSourceType,
		availableRoomsWithPrices,
		mainListingData,
		initListingData,
		updateListingPrices,
		availabilityLoadError,
		queryForGoBack,
		getAleanAvailability,
		availabilityLoading,
	}
}