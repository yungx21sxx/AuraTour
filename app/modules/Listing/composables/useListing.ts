import type {IQueryBooking} from "~/modules/Booking/types/query.types";
import {calculatePrices} from "~/modules/Listing/utils/calculatePrices";
import type {MainListingData, ManualListingDataResponse} from "#shared/types/response/listing.response";
import type {AleanCalculatedPrice, AleanHotelDescription, RoomCategory} from "#shared/types/response/alean.response";
import {PriceUtils} from '#shared/utils/price.utils'
import type {ReservationAbodeTable, ReservationParams} from "#shared/types/server/alean.soap";

type RoomCIDWithOffers = {
    RoomCategoryCID: string
    RoomOffers: AleanCalculatedPrice[]
}


type HotelServiceList = Array<{
    ServiceID: string
    ServiceTypeCID: string
    ServiceTypeName: string
    CID: string
    Name: string
    ServiceMethod: string
}>

type HotelOption = {
    HotelOptionID: string
    InitialAge: string
    NoPlaceTo: string
    Special: string
}

export default () => {
    const listing = useState<ManualListingDataResponse>('manual-listing-data');
    const aleanListing = useState<AleanHotelDescription>('alean-listing-data');
    const listingSourceType = useState<'MANUAL' | 'ALEAN'>('source-type', () => 'MANUAL')
    const queryForGoBack = useState();
    const availableRoomsWithPrices = useState<RoomCIDWithOffers[]>('available-rooms', () => []);
    const availabilityLoadError = useState<boolean>('availability-load-error', () => false);
    const availabilityLoading = useState<boolean>('availability-loading', () => false);
    const hotelAvailableServices = useState<HotelServiceList>('hotel-services', () => []);
    const hotelOptions = useState<HotelOption[] | null>('hotel-options', () => null);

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
            throw createError({statusCode: 404, message: 'Объект не найден'});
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
            hotelOptions.value = availableRooms?.HotelOptionList?.HotelOption ?? null;
            const RoomCIDsWithPrices: RoomCIDWithOffers[] = []
            for (let i = 0; i < aleanListing.value.RoomCategoryList.length; i++) {
                const RoomCategory = aleanListing.value.RoomCategoryList[i];

                if (!RoomCategory) return;

                const RoomCategoryFromReservationAdobeTable = availableRooms.RoomCategoryList.RoomCategory.find(
                    room => room.CID === RoomCategory.RoomCategoryCID
                )
                if (!RoomCategoryFromReservationAdobeTable) {
                    continue;
                }

                // const RoomOffersWithRoomData = availableRooms.OfferList.Offer.find(offer => offer.RoomCategoryID === RoomCategoryFromReservationAdobeTable.RoomCategoryID);

                const RoomOffers = availableRooms.OfferList.Offer.filter(offer => offer.RoomCategoryID === RoomCategoryFromReservationAdobeTable.RoomCategoryID);

                const AllRoomOffers = RoomOffers.map(roomOffer => {
                    const prices = roomOffer.VisitList.Visit[0];

                    if (!prices) return;

                    const RoomPlacingID = roomOffer.RoomPlacingID;
                    const PacketID = roomOffer.PacketID;
                    const PacketName = availableRooms.PacketList.Packet.find(packet => packet.PacketID === PacketID)?.Name;
                    const RoomPlacingName = availableRooms.RoomPlacingList.RoomPlacing.find(placing => placing.RoomPlacingID === RoomPlacingID)?.RoomPlacingName;

                    const nightsCount = calculateNights(
                        reservationParams.checkInDate,
                        reservationParams.checkOutDate
                    )

                    return {
                        totalPrice: Math.trunc(parseFloat(prices.Cost)),
                        dailyPrice: Math.trunc(parseFloat(prices.Cost) / nightsCount),
                        nightsCount,
                        packetName: PacketName,
                        placingName: RoomPlacingName,
                    } as AleanCalculatedPrice
                })

                // const RoomOffer = RoomOffersWithRoomData?.VisitList?.Visit[0];
                RoomCIDsWithPrices.push({
                    RoomCategoryCID: RoomCategory.RoomCategoryCID,
                    RoomOffers: AllRoomOffers
                })
            }
            hotelAvailableServices.value = availableRooms.ServiceList ? availableRooms.ServiceList.Service : [];
            availableRoomsWithPrices.value = RoomCIDsWithPrices;
            aleanListing.value.RoomCategoryList = aleanListing.value.RoomCategoryList
                .map((room) => {
                    const roomCategory = availableRoomsWithPrices.value.find(
                        (price) =>
                            price.RoomCategoryCID === room.RoomCategoryCID
                    );

                    if (!roomCategory) {
                        return {
                            ...room,
                            calculatedPrices: null
                        }
                    }
                    const calculatedPrices = roomCategory.RoomOffers;

                    calculatedPrices.sort((a, b) => a.totalPrice - b.totalPrice);
                    return {
                        ...room,
                        calculatedPrices,
                    } as RoomCategory
                })
                .sort((a, b) => {
                    // Если у обоих есть рассчитанные цены, сортируем по цене
                    if (a.calculatedPrices && b.calculatedPrices)
                        return a.calculatedPrices[0].totalPrice - b.calculatedPrices[0].totalPrice;
                    // Если только у a есть рассчитанные цены, a должен быть первым
                    else if (a.calculatedPrices && !b.calculatedPrices)
                        return -1;
                    // Если только у b есть рассчитанные цены, b должен быть первым
                    else if (!a.calculatedPrices && b.calculatedPrices)
                        return 1;
                    // Если у обоих нет рассчитанных цен, порядок не важен
                    else
                        return 0;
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
        hotelOptions,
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