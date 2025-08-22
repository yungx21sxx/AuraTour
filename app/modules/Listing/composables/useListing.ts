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


interface IPeapleCount {
	adults: number,
	children: number,
	childrenAges: number[]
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
                listing.value = listingResponse as ManualListingDataResponse;

                if (bookingQuery) {
                    const {checkIn, checkOut, ...peapleCount} = bookingQuery;
                    updateListingPrices(checkIn, checkOut, peapleCount)
                }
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
                availableRoomsWithPrices.value = [];
                if (aleanListing.value?.RoomCategoryList) {
                    aleanListing.value.RoomCategoryList.forEach(i => i.calculatedPrices = null);
                }
                return;
            }
            hotelOptions.value = availableRooms?.HotelOptionList?.HotelOption ?? null;
            const RoomCIDsWithPrices: RoomCIDWithOffers[] = []
            for (let i = 0; i < aleanListing.value.RoomCategoryList.length; i++) {
                const RoomCategory = aleanListing.value.RoomCategoryList[i];

                if (!RoomCategory) return;

                const RoomCategoryFromReservationAdobeTable = availableRooms.RoomCategoryList?.RoomCategory?.find(
                    room => room.CID === RoomCategory.RoomCategoryCID
                )
                if (!RoomCategoryFromReservationAdobeTable) {
                    continue;
                }


                const RoomOffers = availableRooms.OfferList?.Offer?.filter(offer => offer.RoomCategoryID === RoomCategoryFromReservationAdobeTable?.RoomCategoryID) || [];

                const AllRoomOffers = RoomOffers.map(roomOffer => {
                    const prices = roomOffer.VisitList.Visit.find(
                        v => v.Begin.startsWith(reservationParams.checkInDate)
                    );

                    if (!prices) return  null;

                    const RoomPlacingID = roomOffer.RoomPlacingID;
                    const PacketID = roomOffer.PacketID;
                    const PacketName = availableRooms.PacketList?.Packet?.find(packet => packet.PacketID === PacketID)?.Name || '';
                    const RoomPlacingName = availableRooms.RoomPlacingList?.RoomPlacing?.find(placing => placing.RoomPlacingID === RoomPlacingID)?.RoomPlacingName || '';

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


                RoomCIDsWithPrices.push({
                    RoomCategoryCID: RoomCategory.RoomCategoryCID,
                    RoomOffers: AllRoomOffers.filter(i => i !== null)
                })

            }

            hotelAvailableServices.value = availableRooms.ServiceList?.Service || [];
            availableRoomsWithPrices.value = RoomCIDsWithPrices.filter(i => (i.RoomOffers && i.RoomOffers[0] !== null && i.RoomOffers.length !== 0));
            if (aleanListing.value?.RoomCategoryList) {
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
                    if (a.calculatedPrices && b.calculatedPrices && a.calculatedPrices.length >= 1 && b.calculatedPrices.length >= 1) {
                        return a.calculatedPrices[0].totalPrice - b.calculatedPrices[0].totalPrice;
                    }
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
            }
        } catch (e) {
            console.log(e)
            availabilityLoadError.value = true;
            availableRoomsWithPrices.value = [];
            if (aleanListing.value?.RoomCategoryList) {
                aleanListing.value.RoomCategoryList.forEach(i => i.calculatedPrices = null);
            }
        } finally {
            availabilityLoading.value = false;
        }

    }

    interface IPeapleCount {
        adults: number;
        childrenAges: number[];
      }

    function updateListingPrices(checkIn: Date, checkOut: Date, peapleCount: IPeapleCount) {
        if (!checkIn || !checkOut) return;

        const listingData = listing.value;
        const {
            pricePeriods,
            minPrice,
            extraPlacesCount,
            extraPlacePrice,
            extraPlaceFreeAge,
            places,
            rooms,
        } = listingData;

        const isHotel = rooms.length > 0;

        // Определяем количество детей, не учитываемых в общем количестве гостей
        let freeChildrenCount = 0;
        if (extraPlaceFreeAge !== null) {
            const eligibleChildren = peapleCount.childrenAges.filter(age => age <= extraPlaceFreeAge);
            if (eligibleChildren.length > 0) {
                freeChildrenCount = 1; // Только один ребёнок размещается бесплатно без учёта
            }
        }

        const totalGuests = peapleCount.adults + peapleCount.childrenAges.length - freeChildrenCount;

        // Хелпер для расчёта доп. мест
        const calculateExtraPlaceCost = (basePlaces: number, extraPlaces: number | null) => {
            const maxCapacity = basePlaces + (extraPlaces || 0);
            if (totalGuests > maxCapacity) {
                return null; // Превышена максимальная вместимость
            }

            const overLimit = Math.max(totalGuests - basePlaces, 0);

            if (extraPlacePrice === null) {
                return overLimit > 0 ? null : 0; // Дополнительные места не предоставляются
            }

            const payingChildren = peapleCount.childrenAges.filter(age => {
                return extraPlaceFreeAge === null || age > extraPlaceFreeAge;
            }).length;

            const paidExtraCount = Math.max(overLimit - (peapleCount.childrenAges.length - payingChildren - freeChildrenCount), 0);

            return paidExtraCount * extraPlacePrice;
        };

        if (isHotel) {
            rooms.forEach(room => {
                const basePlaces = room.places ?? 0;
                const extraPlaces = room.extraPlaces ?? 0;

                const extraCost = calculateExtraPlaceCost(basePlaces, extraPlaces);

                if (extraCost === null) {
                    room.calculatedPrices = null;
                } else {
                    const basePrice = priceUtils.calculateManualPrices(room.pricePeriods, room.minPrice, checkIn, checkOut);
                    if (basePrice) {
                        room.calculatedPrices = {
                            ...basePrice,
                            totalPrice: basePrice.totalPrice + extraCost,
                        };
                    } else {
                        room.calculatedPrices = null;
                    }
                }
            });

            rooms.sort((a, b) => {
                if (a.calculatedPrices && b.calculatedPrices)
                    return a.calculatedPrices.totalPrice - b.calculatedPrices.totalPrice;
                else if (a.calculatedPrices && !b.calculatedPrices)
                    return -1;
                else if (!a.calculatedPrices && b.calculatedPrices)
                    return 1;
                else
                    return 0;
            });

            listingData.calculatedPrices = null;
        } else {
            const basePlaces = places ?? 0;

            const extraCost = calculateExtraPlaceCost(basePlaces, extraPlacesCount);

            if (extraCost === null) {
                listingData.calculatedPrices = null;
            } else {
                const basePrice = priceUtils.calculateManualPrices(pricePeriods, minPrice, checkIn, checkOut);
                if (basePrice) {
                    listingData.calculatedPrices = {
                        ...basePrice,
                        totalPrice: basePrice.totalPrice + extraCost,
                    };
                } else {
                    listingData.calculatedPrices = null;
                }
            }
        }
    }

    function clearListingData() {
        // Очищаем все состояния для освобождения памяти
        listing.value = {} as ManualListingDataResponse;
        aleanListing.value = {} as AleanHotelDescription;
        availableRoomsWithPrices.value = [];
        hotelAvailableServices.value = [];
        hotelOptions.value = null;
        availabilityLoadError.value = false;
        availabilityLoading.value = false;
        queryForGoBack.value = null;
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
        clearListingData,
    }
}